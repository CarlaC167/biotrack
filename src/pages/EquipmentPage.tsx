import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import {
  api, CATEGORIES, CATEGORY_LABEL, PRIORITIES, PRIORITY_LABEL, SAFETY_LABEL, daysText, formatDate, speak, statusSentence, todayLocal, typeIcon,
  type Equipment, type Incident, type MaintenanceLog,
} from "../lib/api";
import QrLabel from "../components/QrLabel";
import { useToast } from "../components/Toast";

interface Detail { equipment: Equipment; logs: MaintenanceLog[]; incidents: Incident[] }

export default function EquipmentPage() {
  const { code = "" } = useParams();
  const location = useLocation();
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [panel, setPanel] = useState<"none" | "maintenance" | "incident">("none");
  const spoken = useRef(false);

  const load = useCallback(async () => {
    setError("");
    try { const d = await api<Detail>(`/equipment/${encodeURIComponent(code)}`); setData(d); return d; }
    catch (e) { setError((e as Error).message); return null; }
  }, [code]);

  useEffect(() => {
    load().then((d) => {
      // si llegó escaneando el QR, la app lee el estado en voz alta
      if (d && !spoken.current && (location.state as { scanned?: boolean } | null)?.scanned) { spoken.current = true; speak(statusSentence(d.equipment)); }
    });
  }, [load, location.state]);

  if (error) return (
    <div className="panel"><h1>{code.toUpperCase()}</h1><p className="error">{error}</p><Link className="btn" to="/">Volver a los equipos</Link></div>
  );
  if (!data) return <div className="skeleton" style={{ height: 320 }} />;
  const e = data.equipment;
  const elapsed = e.interval_days - e.days_left;
  const lifePct = Math.max(0, Math.min(100, (elapsed / e.interval_days) * 100));

  const afterMaintenance = async () => {
    const before = e.safety;
    const d = await load();
    setPanel("none");
    if (d && d.equipment.safety === "safe" && before !== "safe") {
      confetti({ particleCount: 140, spread: 80, origin: { y: 0.35 }, colors: ["#16A34A", "#0D9488", "#2563EB", "#FACC15"] });
      speak(`Listo. ${d.equipment.code.replace("-", " ")} ahora está apto para uso.`);
    }
  };

  return (
    <>
      <Link to="/" className="back">← Todos los equipos</Link>
      <div className="detail-grid">
        <div className="stack">
          {/* Etiqueta de estado: la regla de salud de un vistazo */}
          <AnimatePresence mode="wait">
            <motion.article key={e.safety} className={`tag ${e.safety}`} aria-live="polite"
              initial={{ opacity: 0, rotateX: -20, y: 10 }} animate={{ opacity: 1, rotateX: 0, y: 0 }} exit={{ opacity: 0, rotateX: 20 }} transition={{ duration: 0.35 }}>
              <div className="tag-top">
                <span className="tag-icon">{typeIcon(e.type)}</span>
                <button className="speak-btn" onClick={() => speak(statusSentence(e))}>🔊 Escuchar estado</button>
              </div>
              <p className="tag-status">{SAFETY_LABEL[e.safety]}</p>
              <p className="tag-code">{e.code}</p>
              <p className="tag-name">{e.name}</p>
              <dl className="tag-facts">
                <div><dt>Ubicación</dt><dd>{e.location || "—"}</dd></div>
                <div><dt>Tipo</dt><dd>{e.type}</dd></div>
                <div><dt>Último mantenimiento</dt><dd>{formatDate(e.last_maintenance)}</dd></div>
                <div><dt>Próximo mantenimiento</dt><dd>{formatDate(e.next_maintenance)}</dd></div>
              </dl>
              <div className="progress-life" aria-hidden="true"><motion.span initial={{ width: 0 }} animate={{ width: `${lifePct}%` }} transition={{ duration: 0.9 }} /></div>
              <p className="progress-caption">Ciclo de mantenimiento cada {e.interval_days} días · {daysText(e.days_left)}</p>
              {e.safety === "not_safe" && <p className="tag-warning">⚠️ El mantenimiento está vencido. No uses este equipo con pacientes hasta darle servicio.</p>}
            </motion.article>
          </AnimatePresence>

          <div className="actions">
            <button className="action" aria-expanded={panel === "maintenance"} onClick={() => setPanel(panel === "maintenance" ? "none" : "maintenance")}>
              <span className="ico">🔧</span><b>Registrar mantenimiento</b><small>Actualiza las fechas</small>
            </button>
            <button className="action" aria-expanded={panel === "incident"} onClick={() => setPanel(panel === "incident" ? "none" : "incident")}>
              <span className="ico">🚨</span><b>Reportar incidente</b><small>La IA sugiere la clasificación</small>
            </button>
          </div>
          <AnimatePresence mode="wait">
            {panel === "maintenance" && <Slide key="m"><MaintenanceForm equipment={e} onSaved={afterMaintenance} onCancel={() => setPanel("none")} /></Slide>}
            {panel === "incident" && <Slide key="i"><IncidentForm equipment={e} onSaved={() => { setPanel("none"); load(); }} onCancel={() => setPanel("none")} /></Slide>}
          </AnimatePresence>
        </div>

        <div className="stack">
          <section className="card">
            <h2>🚨 Incidentes</h2>
            {data.incidents.length === 0 ? <p className="muted">No hay incidentes reportados.</p> : (
              <ul className="incidents">{data.incidents.map((i) => <IncidentItem key={i.id} incident={i} onChanged={load} />)}</ul>
            )}
          </section>
          <section className="card">
            <h2>🗂️ Historial de mantenimiento</h2>
            {data.logs.length === 0 ? <p className="muted">Aún no hay mantenimientos registrados en BioTrack.</p> : (
              <ul className="history">{data.logs.map((l) => <li key={l.id}><strong>{formatDate(l.performed_on)}</strong>{l.notes && <span>{l.notes}</span>}</li>)}</ul>
            )}
          </section>
          <QrLabel equipment={e} />
        </div>
      </div>
    </>
  );
}

const Slide = ({ children }: { children: ReactNode }) => (
  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} style={{ overflow: "hidden" }}>{children}</motion.div>
);

function MaintenanceForm({ equipment, onSaved, onCancel }: { equipment: Equipment; onSaved: () => void; onCancel: () => void }) {
  const toast = useToast();
  const [date, setDate] = useState(todayLocal());
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(ev: FormEvent) {
    ev.preventDefault();
    if (date > todayLocal()) { setError("La fecha del mantenimiento no puede ser futura."); return; }
    setBusy(true); setError("");
    try { await api(`/equipment/${equipment.code}/maintenance`, { date, notes }); toast("Mantenimiento registrado."); onSaved(); }
    catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  return (
    <form className="card stack" onSubmit={submit}>
      <h3>🔧 Registrar mantenimiento</h3>
      <label>Fecha en que se realizó<input type="date" required max={todayLocal()} min={equipment.last_maintenance} value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <label>Notas (opcional)<textarea rows={2} maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej. Calibrado, se cambiaron los cables del ECG" /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row"><button className="btn" disabled={busy}>{busy ? "Guardando…" : "Guardar mantenimiento"}</button><button type="button" className="btn ghost" onClick={onCancel}>Cancelar</button></div>
    </form>
  );
}

function IncidentForm({ equipment, onSaved, onCancel }: { equipment: Equipment; onSaved: () => void; onCancel: () => void }) {
  const toast = useToast();
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(ev: FormEvent) {
    ev.preventDefault();
    setBusy(true); setError("");
    try {
      const r = await api<{ aiAvailable: boolean }>(`/equipment/${equipment.code}/incidents`, { description });
      toast(r.aiAvailable ? "Incidente enviado. Revisa la sugerencia de la IA." : "Incidente enviado. Clasifícalo abajo.");
      onSaved();
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  return (
    <form className="card stack" onSubmit={submit}>
      <h3>🚨 Reportar incidente</h3>
      <label>¿Qué falla tiene el equipo?<textarea rows={3} required minLength={5} maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ej. La pantalla parpadea cuando se mueve el monitor" /></label>
      <p className="muted small">🔒 Solo se envía este texto a la IA. Nunca escribas nombres ni datos de pacientes.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row"><button className="btn" disabled={busy}>{busy ? "Enviando…" : "Enviar reporte"}</button><button type="button" className="btn ghost" onClick={onCancel}>Cancelar</button></div>
    </form>
  );
}

// Revisión humana: la IA sugiere, el técnico confirma
function IncidentItem({ incident, onChanged }: { incident: Incident; onChanged: () => void }) {
  const toast = useToast();
  const [category, setCategory] = useState(incident.ai_category ?? "other");
  const [priority, setPriority] = useState(incident.ai_priority ?? "medium");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function confirm() {
    setBusy(true); setError("");
    try { await api(`/incidents/${incident.id}/confirm`, { category, priority }); toast("Clasificación confirmada."); onChanged(); }
    catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  return (
    <li className={`incident ${incident.status}`}>
      <p style={{ fontWeight: 600 }}>“{incident.description}”</p>
      <p className="muted small">{new Date(incident.created_at).toLocaleString("es-EC")}</p>
      {incident.status === "confirmed" ? (
        <p className="small">✅ Confirmado: <b>{CATEGORY_LABEL[incident.category ?? ""] ?? incident.category}</b> · prioridad <span className={`prio-${incident.priority}`}>{PRIORITY_LABEL[incident.priority ?? ""]?.toLowerCase()}</span></p>
      ) : (
        <div className="review">
          {incident.ai_category
            ? <><span className="ai-chip">🤖 Sugerencia de la IA</span><p className="small" style={{ margin: 0 }}><b>{CATEGORY_LABEL[incident.ai_category] ?? incident.ai_category}</b>, prioridad <span className={`prio-${incident.ai_priority}`}>{PRIORITY_LABEL[incident.ai_priority ?? ""]?.toLowerCase()}</span>. {incident.ai_summary}</p></>
            : <p className="small" style={{ margin: 0 }}>No hay sugerencia de la IA. Clasifícalo tú.</p>}
          <div className="row">
            <label>Categoría<select value={category} onChange={(e) => setCategory(e.target.value)}>{CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}</select></label>
            <label>Prioridad<select value={priority} onChange={(e) => setPriority(e.target.value)}>{PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}</select></label>
          </div>
          {error && <p className="error">{error}</p>}
          <button className="btn small" style={{ alignSelf: "flex-start" }} onClick={confirm} disabled={busy}>{busy ? "Guardando…" : "✓ Confirmar clasificación"}</button>
        </div>
      )}
    </li>
  );
}
