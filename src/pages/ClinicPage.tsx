import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "../lib/supabase";
import { api, type Member, type Profile } from "../lib/api";

const initials = (n: string) => n.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
const COLORS = ["#0D9488", "#2563EB", "#7C3AED", "#DB2777", "#EA580C", "#16A34A"];

export default function ClinicPage({ profile }: { profile: Profile }) {
  const [copied, setCopied] = useState(false);
  const [members, setMembers] = useState<Member[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ members: Member[] }>("/clinic/members").then((r) => setMembers(r.members)).catch((e) => setError(e.message));
  }, []);

  const totalM = members?.reduce((s, m) => s + m.maintenances, 0) ?? 0;
  const totalI = members?.reduce((s, m) => s + m.incidents, 0) ?? 0;

  return (
    <>
      <Link to="/" className="back">← Todos los equipos</Link>
      <div className="clinic-grid">
        <section className="panel stack">
          <p className="eyebrow">Mi clínica</p>
          <h1>{profile.clinics.name}</h1>
          <p>Sesión iniciada como <strong>{profile.full_name}</strong> ({profile.role === "manager" ? "responsable" : "técnico"}).</p>
          <div className="card" style={{ background: "var(--soft)", boxShadow: "none" }}>
            <p className="muted small">Código de la clínica. Compártelo para que otros técnicos se unan.</p>
            <p className="join-code grad-text">{profile.clinics.join_code}</p>
            <button className="btn ghost small" onClick={async () => { await navigator.clipboard.writeText(profile.clinics.join_code); setCopied(true); setTimeout(() => setCopied(false), 1800); }}>{copied ? "¡Copiado!" : "📋 Copiar código"}</button>
          </div>
          <button className="btn ghost" onClick={() => supabase.auth.signOut()}>Cerrar sesión</button>
        </section>

        <section className="panel stack">
          <div className="list-head" style={{ marginBottom: 0 }}>
            <div><p className="eyebrow">Equipo de trabajo</p><h2 style={{ margin: 0 }}>{members ? `${members.length} ${members.length === 1 ? "persona" : "personas"}` : "…"}</h2></div>
            <div className="avatar-stack" aria-hidden="true">
              {members?.slice(0, 5).map((m, i) => <span key={i} className="avatar" style={{ background: COLORS[i % COLORS.length] }}>{initials(m.name)}</span>)}
            </div>
          </div>
          {members && members.length > 0 && (
            <div className="team-stats">
              <div><strong>{totalM}</strong><span>mantenimientos registrados</span></div>
              <div><strong>{totalI}</strong><span>incidentes reportados</span></div>
            </div>
          )}
          {error && <p className="error">{error}</p>}
          {!members && !error && <div className="skeleton" style={{ height: 160 }} />}
          <motion.ul className="members" initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05 } } }}>
            {members?.map((m, i) => (
              <motion.li key={i} variants={{ hidden: { opacity: 0, x: -8 }, show: { opacity: 1, x: 0 } }} className={m.me ? "me" : ""}>
                <span className="avatar big" style={{ background: COLORS[i % COLORS.length] }}>{initials(m.name)}</span>
                <span className="grow">
                  <b>{m.name}{m.me && <span className="you">Tú</span>}</b>
                  <small>{m.role === "manager" ? "👑 Responsable" : "🔧 Técnico"} · desde {new Date(m.since).toLocaleDateString("es-EC", { day: "numeric", month: "short", year: "numeric" })}</small>
                </span>
                <span className="member-stats" title="Mantenimientos e incidentes registrados">
                  <span>🔧 {m.maintenances}</span><span>🚨 {m.incidents}</span>
                </span>
              </motion.li>
            ))}
          </motion.ul>
          {members && members.length === 1 && <p className="muted small">Comparte el código de la clínica para que tu equipo se una.</p>}
        </section>
      </div>
    </>
  );
}
