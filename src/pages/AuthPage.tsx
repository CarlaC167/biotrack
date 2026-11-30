import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { supabase } from "../lib/supabase";
import { Logo } from "../components/Header";
import TechnicianScene from "../components/TechnicianScene";

export default function AuthPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "info"; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const { data, error } = mode === "login"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });
    setBusy(false);
    if (error) setMsg({ kind: "error", text: error.message.includes("Invalid login") ? "Correo o contraseña incorrectos." : error.message.includes("already registered") ? "Ese correo ya tiene una cuenta. Inicia sesión." : error.message });
    else if (mode === "signup" && !data.session) setMsg({ kind: "info", text: "Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión." });
  }

  return (
    <main className="auth">
      <section className="auth-hero">
        <div className="auth-brand"><Logo size={46} /><span>Bio<b className="grad-text">Track</b></span></div>
        <motion.span className="auth-badge" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>🩺 Hecho para técnicos biomédicos</motion.span>
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          Cada equipo listo, <span className="grad-text">cada paciente seguro.</span>
        </motion.h1>
        <p>Escanea el QR de un equipo biomédico y en segundos sabrás si puede usarse, cuándo fue su último mantenimiento y cuándo le toca el próximo.</p>
        <motion.div className="scene-wrap" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 }}>
          <TechnicianScene />
        </motion.div>
        <div className="auth-chips">
          <span>⏰ Alertas de mantenimiento vencido</span>
          <span>🤖 Incidentes clasificados con IA</span>
          <span>📄 Reportes para auditorías</span>
        </div>
      </section>
      <motion.form className="panel auth-form" onSubmit={submit} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <h2>{mode === "login" ? "Inicia sesión" : "Crea tu cuenta"}</h2>
        <p className="muted small">{mode === "login" ? "Ingresa con tu cuenta de técnico." : "Solo necesitas un correo y una contraseña."}</p>
        <label>Correo<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tecnico@clinica.com" /></label>
        <label>Contraseña<input type="password" required minLength={6} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo 6 caracteres" /></label>
        {msg && <p className={msg.kind === "error" ? "error" : "info"} role="status">{msg.text}</p>}
        <button className="btn" disabled={busy}>{busy ? "Un momento…" : mode === "login" ? "Entrar" : "Crear cuenta"}</button>
        <button type="button" className="link" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setMsg(null); }}>
          {mode === "login" ? "¿Eres nuevo? Crea una cuenta" : "¿Ya tienes cuenta? Inicia sesión"}
        </button>
      </motion.form>
    </main>
  );
}
