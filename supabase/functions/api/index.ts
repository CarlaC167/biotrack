// BioTrack · Backend / API (Supabase Edge Function, Deno + TypeScript)
// Es el único camino a la base de datos: valida la sesión, aplica las reglas
// del negocio y llama a la IA (opcional). La clave secreta nunca llega al celular.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type": "application/json" } });

// ---------- Reglas del negocio ----------
const TZ = "America/Guayaquil";
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const CODE_RE = /^[A-Z]{2,5}-\d{3,5}$/;
const DUE_SOON_DAYS = 7;

function addDays(date: string, days: number) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
}
// Regla de validación de salud: fechas reales y no futuras
function validMaintenanceDate(value: unknown): string {
  if (typeof value !== "string" || !DATE_RE.test(value) || Number.isNaN(Date.parse(value + "T00:00:00Z")))
    throw new ApiError(400, "Ingresa una fecha válida.");
  if (value > today()) throw new ApiError(400, "La fecha del mantenimiento no puede ser futura.");
  if (value < "2000-01-01") throw new ApiError(400, "La fecha del mantenimiento no es válida.");
  return value;
}
// Regla de validación de salud: mantenimiento vencido = no apto para uso
function withSafety(e: { last_maintenance: string; interval_days: number }) {
  const next = addDays(e.last_maintenance, e.interval_days);
  const daysLeft = daysBetween(today(), next);
  const safety = daysLeft < 0 ? "not_safe" : daysLeft <= DUE_SOON_DAYS ? "due_soon" : "safe";
  return { ...e, next_maintenance: next, days_left: daysLeft, safety };
}
const text = (v: unknown, min: number, max: number, field: string) => {
  const s = typeof v === "string" ? v.trim() : "";
  if (s.length < min || s.length > max) throw new ApiError(400, `${field} debe tener entre ${min} y ${max} caracteres.`);
  return s;
};

// ---------- IA opcional (Claude API) ----------
const CATEGORIES = ["electrical", "display", "mechanical", "software", "sensor or accessory", "other"];
async function suggestClassification(description: string, equipmentType: string) {
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return null; // sin clave, la app funciona igual: el técnico clasifica a mano
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: Deno.env.get("CLAUDE_MODEL") ?? "claude-haiku-5-5",
        max_tokens: 200,
        system:
          "Clasificas reportes de incidentes de equipos biomédicos. " +
          `Reply ONLY with JSON: {"category": one of ${JSON.stringify(CATEGORIES)}, ` +
          '"priority": "low" | "medium" | "high", "summary": short sentence}. ' +
          "Usa prioridad high solo si la falla puede afectar la seguridad del paciente. El summary debe estar en español.",
        messages: [{ role: "user", content: `Tipo de equipo: ${equipmentType}\nReporte: ${description}` }],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const raw = (data.content ?? []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
    const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
    return {
      category: CATEGORIES.includes(parsed.category) ? parsed.category : "other",
      priority: ["low", "medium", "high"].includes(parsed.priority) ? parsed.priority : "medium",
      summary: String(parsed.summary ?? "").slice(0, 200),
    };
  } catch {
    return null;
  }
}

// ---------- Helpers de datos ----------
async function getUser(req: Request) {
  const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) throw new ApiError(401, "Tu sesión expiró. Vuelve a iniciar sesión.");
  return data.user;
}
async function getProfile(userId: string) {
  const { data } = await db.from("profiles").select("user_id, full_name, role, clinic_id, clinics(name, join_code)")
    .eq("user_id", userId).maybeSingle();
  return data;
}
async function requireClinic(userId: string) {
  const p = await getProfile(userId);
  if (!p) throw new ApiError(403, "Primero crea una clínica o únete a una.");
  return p.clinic_id as string;
}
async function findEquipment(clinicId: string, code: string) {
  const { data } = await db.from("equipment").select("*").eq("clinic_id", clinicId).eq("code", code.toUpperCase()).maybeSingle();
  if (!data) throw new ApiError(404, `No hay ningún equipo con el código ${code.toUpperCase()} en tu clínica.`);
  return data;
}
function joinCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => chars[n % chars.length]).join("");
}
function check(error: { message: string } | null) {
  if (!error) return;
  if (error.message.includes("duplicate key")) throw new ApiError(409, "Ese código ya existe en tu clínica.");
  if (error.message.includes("Maintenance date")) throw new ApiError(400, "La fecha del mantenimiento no puede ser futura ni imposible.");
  throw new ApiError(500, "La base de datos rechazó la solicitud: " + error.message);
}

// ---------- Rutas ----------
async function handle(req: Request) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^.*\/api/, "") || "/";
  const parts = path.split("/").filter(Boolean);
  const method = req.method;
  const body = method === "POST" ? await req.json().catch(() => ({})) : {};
  const user = await getUser(req);

  // GET /me  → perfil y clínica
  if (method === "GET" && path === "/me") return json({ profile: await getProfile(user.id) });

  // POST /onboard  → crear clínica o unirse con código
  if (method === "POST" && path === "/onboard") {
    if (await getProfile(user.id)) throw new ApiError(409, "Ya perteneces a una clínica.");
    const fullName = text(body.fullName, 2, 80, "El nombre");
    let clinicId: string;
    if (body.mode === "create") {
      const { data, error } = await db.from("clinics")
        .insert({ name: text(body.clinicName, 2, 80, "El nombre de la clínica"), join_code: joinCode() }).select().single();
      check(error); clinicId = data!.id;
    } else {
      const code = String(body.joinCode ?? "").trim().toUpperCase();
      const { data } = await db.from("clinics").select("id").eq("join_code", code).maybeSingle();
      if (!data) throw new ApiError(404, "Ese código de clínica no existe. Confírmalo con tu responsable.");
      clinicId = data.id;
    }
    const { error } = await db.from("profiles").insert({
      user_id: user.id, clinic_id: clinicId, full_name: fullName, role: body.mode === "create" ? "manager" : "technician",
    });
    check(error);
    return json({ profile: await getProfile(user.id) }, 201);
  }

  const clinicId = await requireClinic(user.id);

  // GET /equipment  → lista con estado de seguridad
  if (method === "GET" && path === "/equipment") {
    const { data, error } = await db.from("equipment").select("*").eq("clinic_id", clinicId).order("code");
    check(error);
    return json({ equipment: (data ?? []).map(withSafety), today: today() });
  }

  // POST /equipment  → registrar equipo
  if (method === "POST" && path === "/equipment") {
    const code = String(body.code ?? "").trim().toUpperCase();
    if (!CODE_RE.test(code)) throw new ApiError(400, "Usa un código como EQ-001 (letras, guion y 3 a 5 dígitos).");
    const interval = Number(body.intervalDays);
    if (!Number.isInteger(interval) || interval < 1 || interval > 730)
      throw new ApiError(400, "El intervalo de mantenimiento debe estar entre 1 y 730 días.");
    const { data, error } = await db.from("equipment").insert({
      clinic_id: clinicId, code,
      name: text(body.name, 2, 80, "El nombre"),
      type: text(body.type, 2, 60, "El tipo"),
      location: typeof body.location === "string" ? body.location.trim().slice(0, 80) : "",
      last_maintenance: validMaintenanceDate(body.lastMaintenance),
      interval_days: interval,
    }).select().single();
    check(error);
    return json({ equipment: withSafety(data) }, 201);
  }

  // POST /equipment/sample  → datos de ejemplo para la demo (ficticios)
  if (method === "POST" && path === "/equipment/sample") {
    const t = today();
    const rows = [
      ["EQ-001", "Monitor de ECG", "Monitor de ECG", "Sala 1", addDays(t, -20), 30],
      ["EQ-002", "Monitor de ECG", "Monitor de ECG", "Sala 2", addDays(t, -40), 30],
      ["EQ-003", "Bomba de infusión", "Bomba de infusión", "Emergencia", addDays(t, -85), 90],
      ["EQ-004", "Desfibrilador", "Desfibrilador", "Emergencia", addDays(t, -10), 180],
      ["EQ-005", "Monitor multiparámetro", "Monitor multiparámetro", "UCI", addDays(t, -200), 180],
    ].map(([code, name, type, location, last, interval]) => ({
      clinic_id: clinicId, code, name, type, location, last_maintenance: last, interval_days: interval,
    }));
    const { error } = await db.from("equipment").upsert(rows, { onConflict: "clinic_id,code", ignoreDuplicates: true });
    check(error);
    return json({ ok: true }, 201);
  }

  // GET /equipment/:code  → detalle, historial e incidentes
  if (method === "GET" && parts[0] === "equipment" && parts.length === 2) {
    const eq = await findEquipment(clinicId, parts[1]);
    const [logs, incidents] = await Promise.all([
      db.from("maintenance_logs").select("*").eq("equipment_id", eq.id).order("performed_on", { ascending: false }).limit(10),
      db.from("incidents").select("*").eq("equipment_id", eq.id).order("created_at", { ascending: false }).limit(10),
    ]);
    return json({ equipment: withSafety(eq), logs: logs.data ?? [], incidents: incidents.data ?? [] });
  }

  // POST /equipment/:code/maintenance  → registrar mantenimiento
  if (method === "POST" && parts[0] === "equipment" && parts[2] === "maintenance") {
    const eq = await findEquipment(clinicId, parts[1]);
    const date = validMaintenanceDate(body.date);
    if (date < eq.last_maintenance)
      throw new ApiError(400, `La fecha debe ser igual o posterior al último mantenimiento (${eq.last_maintenance}).`);
    const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 300) : "";
    const ins = await db.from("maintenance_logs").insert({ equipment_id: eq.id, performed_on: date, notes, performed_by: user.id });
    check(ins.error);
    const { data, error } = await db.from("equipment").update({ last_maintenance: date }).eq("id", eq.id).select().single();
    check(error);
    return json({ equipment: withSafety(data) }, 201);
  }

  // POST /equipment/:code/incidents  → reportar incidente (IA sugiere)
  if (method === "POST" && parts[0] === "equipment" && parts[2] === "incidents") {
    const eq = await findEquipment(clinicId, parts[1]);
    const description = text(body.description, 5, 500, "La descripción");
    const ai = await suggestClassification(description, eq.type); // solo se envía el texto, nunca datos de pacientes
    const { data, error } = await db.from("incidents").insert({
      equipment_id: eq.id, description, reported_by: user.id,
      ai_category: ai?.category ?? null, ai_priority: ai?.priority ?? null, ai_summary: ai?.summary ?? null,
    }).select().single();
    check(error);
    return json({ incident: data, aiAvailable: ai !== null }, 201);
  }

  // POST /incidents/:id/confirm  → revisión humana: el técnico decide
  if (method === "POST" && parts[0] === "incidents" && parts[2] === "confirm") {
    const category = CATEGORIES.includes(body.category) ? body.category : null;
    const priority = ["low", "medium", "high"].includes(body.priority) ? body.priority : null;
    if (!category || !priority) throw new ApiError(400, "Elige una categoría y una prioridad.");
    const { data: inc } = await db.from("incidents").select("id, equipment(clinic_id)").eq("id", parts[1]).maybeSingle();
    // deno-lint-ignore no-explicit-any
    if (!inc || (inc as any).equipment?.clinic_id !== clinicId) throw new ApiError(404, "No se encontró el incidente.");
    const { data, error } = await db.from("incidents").update({
      category, priority, status: "confirmed", confirmed_by: user.id, confirmed_at: new Date().toISOString(),
    }).eq("id", parts[1]).select().single();
    check(error);
    return json({ incident: data });
  }

  // GET /clinic/members  → equipo de trabajo de la clínica (sin correos, por privacidad)
  if (method === "GET" && path === "/clinic/members") {
    const { data, error } = await db.from("profiles").select("user_id, full_name, role, created_at")
      .eq("clinic_id", clinicId).order("created_at");
    check(error);
    const members = data ?? [];
    const ids = members.map((m) => m.user_id);
    const [logs, incs] = await Promise.all([
      db.from("maintenance_logs").select("performed_by").in("performed_by", ids),
      db.from("incidents").select("reported_by").in("reported_by", ids),
    ]);
    const countBy = (rows: Record<string, string>[] | null, key: string) => {
      const c: Record<string, number> = {};
      (rows ?? []).forEach((r) => { c[r[key]] = (c[r[key]] ?? 0) + 1; });
      return c;
    };
    const m = countBy(logs.data, "performed_by"), i = countBy(incs.data, "reported_by");
    return json({
      members: members.map((p) => ({
        name: p.full_name, role: p.role, since: p.created_at,
        maintenances: m[p.user_id] ?? 0, incidents: i[p.user_id] ?? 0, me: p.user_id === user.id,
      })),
    });
  }

  // GET /incidents/pending  → incidentes por revisar en toda la clínica
  if (method === "GET" && path === "/incidents/pending") {
    const { data, error } = await db.from("incidents")
      .select("id, description, ai_category, ai_priority, ai_summary, created_at, equipment!inner(code, name, clinic_id)")
      .eq("equipment.clinic_id", clinicId).eq("status", "pending_review")
      .order("created_at", { ascending: false }).limit(20);
    check(error);
    return json({ incidents: data ?? [] });
  }

  // GET /report?month=YYYY-MM  → reporte mensual para la gerencia y auditorías
  if (method === "GET" && path === "/report") {
    const month = url.searchParams.get("month") ?? today().slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(month)) throw new ApiError(400, "Usa un mes como 2026-11.");
    const from = `${month}-01`;
    const [y, m] = month.split("-").map(Number);
    const to = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10); // primer día del mes siguiente
    const [eq, logs, incs, clinic] = await Promise.all([
      db.from("equipment").select("*").eq("clinic_id", clinicId).order("code"),
      db.from("maintenance_logs").select("performed_on, notes, equipment!inner(code, name, clinic_id)")
        .eq("equipment.clinic_id", clinicId).gte("performed_on", from).lt("performed_on", to).order("performed_on"),
      db.from("incidents").select("description, status, category, priority, ai_category, created_at, equipment!inner(code, name, clinic_id)")
        .eq("equipment.clinic_id", clinicId).gte("created_at", from).lt("created_at", to).order("created_at"),
      db.from("clinics").select("name").eq("id", clinicId).single(),
    ]);
    check(eq.error); check(logs.error); check(incs.error);
    return json({
      month, clinic: clinic.data?.name ?? "", generatedOn: today(),
      equipment: (eq.data ?? []).map(withSafety), logs: logs.data ?? [], incidents: incs.data ?? [],
    });
  }

  throw new ApiError(404, "Ruta no encontrada.");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    return await handle(req);
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: "Error inesperado del servidor." }, 500);
  }
});
