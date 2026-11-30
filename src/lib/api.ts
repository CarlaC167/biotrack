import { supabase, SUPABASE_URL, anonKey } from "./supabase";

export type Safety = "safe" | "due_soon" | "not_safe";
export interface Equipment {
  id: string; code: string; name: string; type: string; location: string;
  last_maintenance: string; interval_days: number;
  next_maintenance: string; days_left: number; safety: Safety;
}
export interface MaintenanceLog { id: string; performed_on: string; notes: string; created_at: string }
export interface Incident {
  id: string; description: string; status: "pending_review" | "confirmed";
  ai_category: string | null; ai_priority: string | null; ai_summary: string | null;
  category: string | null; priority: string | null; created_at: string;
}
export interface Profile {
  user_id: string; full_name: string; role: "technician" | "manager"; clinic_id: string;
  clinics: { name: string; join_code: string };
}

// Toda la comunicación pasa por la API (Edge Function) con HTTPS + JSON + token de sesión
export async function api<T>(path: string, body?: unknown): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const res = await fetch(`${SUPABASE_URL}/functions/v1/api${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: anonKey,
      Authorization: `Bearer ${token}`,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(payload.error ?? `No se pudo completar la solicitud (${res.status}).`);
  return payload as T;
}

export const CATEGORIES = ["electrical", "display", "mechanical", "software", "sensor or accessory", "other"];
export const PRIORITIES = ["low", "medium", "high"];
export const CATEGORY_LABEL: Record<string, string> = {
  electrical: "Eléctrica", display: "Pantalla", mechanical: "Mecánica", software: "Software", "sensor or accessory": "Sensor o accesorio", other: "Otra",
};
export const PRIORITY_LABEL: Record<string, string> = { low: "Baja", medium: "Media", high: "Alta" };
export const EQUIPMENT_TYPES = [
  "Monitor de ECG", "Monitor multiparámetro", "Bomba de infusión", "Desfibrilador", "Ventilador",
  "Oxímetro de pulso", "Aspirador de secreciones", "Electrobisturí", "Otro",
];
export function typeIcon(type: string) {
  const t = type.toLowerCase();
  if (t.includes("ecg")) return "💓";
  if (t.includes("monitor")) return "📈";
  if (t.includes("bomba") || t.includes("infus")) return "💧";
  if (t.includes("desfib") || t.includes("defib")) return "⚡";
  if (t.includes("ventil")) return "🫁";
  if (t.includes("oxím") || t.includes("oxim")) return "🩸";
  if (t.includes("aspira")) return "🌀";
  if (t.includes("bistur")) return "🔌";
  return "🩺";
}

export const SAFETY_LABEL: Record<Safety, string> = {
  safe: "Apto para uso",
  due_soon: "Mantenimiento próximo",
  not_safe: "No apto para uso",
};

export function todayLocal() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Guayaquil" }).format(new Date());
}
export function formatDate(d: string) {
  return new Date(d + "T00:00:00").toLocaleDateString("es-EC", { day: "numeric", month: "short", year: "numeric" });
}
export function daysText(n: number) {
  if (n < 0) return `vencido hace ${-n} día${n === -1 ? "" : "s"}`;
  if (n === 0) return "vence hoy";
  return `en ${n} día${n === 1 ? "" : "s"}`;
}
// Extrae el código desde un QR (puede ser "EQ-001" o un link .../#/e/EQ-001)
export function codeFromScan(text: string) {
  const m = text.toUpperCase().match(/[A-Z]{2,5}-\d{3,5}/);
  return m ? m[0] : null;
}
export function publicUrl(code: string) {
  const base = (import.meta.env.VITE_PUBLIC_APP_URL as string) || window.location.origin + window.location.pathname;
  return `${base.replace(/\/$/, "")}/#/e/${code}`;
}

export interface PendingIncident {
  id: string; description: string; ai_category: string | null; ai_priority: string | null; ai_summary: string | null;
  created_at: string; equipment: { code: string; name: string };
}
export interface MonthReport {
  month: string; clinic: string; generatedOn: string; equipment: Equipment[];
  logs: { performed_on: string; notes: string; equipment: { code: string; name: string } }[];
  incidents: { description: string; status: string; category: string | null; priority: string | null; ai_category: string | null; created_at: string; equipment: { code: string; name: string } }[];
}
export function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: "America/Guayaquil" }).format(new Date()));
  return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
}

// ---------- Voz (lee el estado del equipo en voz alta) ----------
const VOICE_KEY = "biotrack-voz";
export const voiceOn = () => { try { return localStorage.getItem(VOICE_KEY) !== "off"; } catch { return true; } };
export const setVoice = (on: boolean) => { try { localStorage.setItem(VOICE_KEY, on ? "on" : "off"); } catch { /* sin almacenamiento */ } if (!on) window.speechSynthesis?.cancel(); };
export function speak(text: string) {
  if (!("speechSynthesis" in window) || !voiceOn()) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "es-ES";
  const v = window.speechSynthesis.getVoices().find((x) => x.lang.startsWith("es"));
  if (v) u.voice = v;
  window.speechSynthesis.speak(u);
}
export function statusSentence(e: Equipment) {
  const code = e.code.replace("-", " ");
  if (e.safety === "not_safe") return `${code}, ${e.name}. No apto para uso. El mantenimiento venció hace ${-e.days_left} días.`;
  if (e.safety === "due_soon") return `${code}, ${e.name}. Apto para uso, pero el mantenimiento vence ${e.days_left === 0 ? "hoy" : `en ${e.days_left} días`}.`;
  return `${code}, ${e.name}. Apto para uso. Próximo mantenimiento en ${e.days_left} días.`;
}

export interface Member { name: string; role: "technician" | "manager"; since: string; maintenances: number; incidents: number; me: boolean }
