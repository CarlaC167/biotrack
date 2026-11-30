import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { api, EQUIPMENT_TYPES, todayLocal, typeIcon } from "../lib/api";
import { useToast } from "../components/Toast";

export default function NewEquipment() {
  const navigate = useNavigate();
  const toast = useToast();
  const [f, setF] = useState({ code: "", name: "", type: EQUIPMENT_TYPES[0], location: "", lastMaintenance: todayLocal(), intervalDays: 180 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF({ ...f, [k]: k === "intervalDays" ? Number(e.target.value) : k === "code" ? e.target.value.toUpperCase() : e.target.value });

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    // Misma regla que el servidor, para avisar antes de enviar
    if (!/^[A-Z]{2,5}-\d{3,5}$/.test(f.code)) return setError("Usa un código como EQ-001.");
    if (f.lastMaintenance > todayLocal()) return setError("El último mantenimiento no puede tener fecha futura.");
    if (f.intervalDays < 1 || f.intervalDays > 730) return setError("El intervalo debe estar entre 1 y 730 días.");
    setBusy(true); setError("");
    try { await api("/equipment", f); toast(`${f.code} registrado.`); navigate(`/e/${f.code}`); }
    catch (e) { setError((e as Error).message); setBusy(false); }
  }

  return (
    <>
      <Link to="/" className="back">← Todos los equipos</Link>
      <motion.form className="panel stack" style={{ maxWidth: 640 }} onSubmit={submit} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="row" style={{ alignItems: "center" }}>
          <span className="eq-icon" style={{ fontSize: 26 }}>{typeIcon(f.type)}</span>
          <div><h1 style={{ margin: 0 }}>Agregar equipo</h1><p className="muted small" style={{ margin: 0 }}>Se generará su etiqueta QR automáticamente.</p></div>
        </div>
        <div className="row">
          <label>Código<input required placeholder="EQ-006" value={f.code} onChange={set("code")} /></label>
          <label>Tipo<select value={f.type} onChange={set("type")}>{EQUIPMENT_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        </div>
        <label>Nombre<input required placeholder="Ej. Monitor de ECG Philips" value={f.name} onChange={set("name")} /></label>
        <label>Ubicación<input placeholder="Ej. Sala 3" value={f.location} onChange={set("location")} /></label>
        <div className="row">
          <label>Último mantenimiento<input type="date" required max={todayLocal()} value={f.lastMaintenance} onChange={set("lastMaintenance")} /></label>
          <label>Mantenimiento cada (días)<input type="number" required min={1} max={730} value={f.intervalDays} onChange={set("intervalDays")} /></label>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? "Guardando…" : "Guardar equipo"}</button>
      </motion.form>
    </>
  );
}
