import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { api, type Profile } from "../lib/api";
import { supabase } from "../lib/supabase";
import { Logo } from "../components/Header";

export default function Onboarding({ onDone }: { onDone: (p: Profile) => void }) {
  const [mode, setMode] = useState<"join" | "create">("create");
  const [fullName, setFullName] = useState("");
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const r = await api<{ profile: Profile }>("/onboard", mode === "create" ? { mode, fullName, clinicName: value } : { mode, fullName, joinCode: value });
      onDone(r.profile);
    } catch (err) { setError((err as Error).message); }
    setBusy(false);
  }

  return (
    <main className="center">
      <motion.form className="panel" onSubmit={submit} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Logo size={44} />
        <h1>Configura tu clínica</h1>
        <p className="muted">Crea tu clínica, o únete a la de tu equipo con el código que te compartieron.</p>
        <div className="segmented" role="tablist">
          <button type="button" role="tab" aria-selected={mode === "create"} onClick={() => setMode("create")}>Crear clínica</button>
          <button type="button" role="tab" aria-selected={mode === "join"} onClick={() => setMode("join")}>Unirme con código</button>
        </div>
        <label>Tu nombre<input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Ej. Carla Pérez" /></label>
        {mode === "join"
          ? <label>Código de la clínica<input required placeholder="6 caracteres" value={value} onChange={(e) => setValue(e.target.value.toUpperCase())} /></label>
          : <label>Nombre de la clínica<input required value={value} onChange={(e) => setValue(e.target.value)} placeholder="Ej. Clínica San José" /></label>}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? "Guardando…" : mode === "join" ? "Unirme a la clínica" : "Crear clínica"}</button>
        <button type="button" className="link" onClick={() => supabase.auth.signOut()}>Cerrar sesión</button>
      </motion.form>
    </main>
  );
}
