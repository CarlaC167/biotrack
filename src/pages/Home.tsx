import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { animate, motion } from "framer-motion";
import { api, codeFromScan, CATEGORY_LABEL, daysText, formatDate, greeting, PRIORITY_LABEL, SAFETY_LABEL, typeIcon, type Equipment, type PendingIncident, type Profile, type Safety } from "../lib/api";
import Scanner from "../components/Scanner";
import { StatusBadge } from "../components/StatusDot";
import { useToast } from "../components/Toast";

type Filter = "all" | Safety;
const COLORS: Record<Safety, string> = { not_safe: "#DC2626", due_soon: "#D97706", safe: "#16A34A" };
const grid = { hidden: {}, show: { transition: { staggerChildren: 0.04 } } };
const item = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } };

export default function Home({ profile }: { profile: Profile }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [items, setItems] = useState<Equipment[] | null>(null);
  const [incidents, setIncidents] = useState<PendingIncident[]>([]);
  const [error, setError] = useState("");
  const [scanning, setScanning] = useState(false);
  const [typed, setTyped] = useState("");
  const [typedError, setTypedError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");

  const load = useCallback(() => {
    api<{ equipment: Equipment[] }>("/equipment").then((r) => setItems(r.equipment)).catch((e) => setError(e.message));
    api<{ incidents: PendingIncident[] }>("/incidents/pending").then((r) => setIncidents(r.incidents)).catch(() => undefined);
  }, []);
  useEffect(load, [load]);

  const openScanned = useCallback((code: string) => navigate(`/e/${code}`, { state: { scanned: true } }), [navigate]);
  function submitCode(e: FormEvent) {
    e.preventDefault();
    const code = codeFromScan(typed);
    if (!code) { setTypedError("Usa un código como EQ-001."); return; }
    navigate(`/e/${code}`, { state: { scanned: true } });
  }
  async function addSample() {
    try { await api("/equipment/sample", {}); toast("Se agregaron 5 equipos de ejemplo."); load(); } catch (e) { setError((e as Error).message); }
  }

  const counts: Record<Safety, number> = { not_safe: 0, due_soon: 0, safe: 0 };
  items?.forEach((i) => counts[i.safety]++);
  const total = items?.length ?? 0;
  const compliance = total ? Math.round(((counts.safe + counts.due_soon) / total) * 100) : 0;
  const shown = (items ?? [])
    .filter((i) => filter === "all" || i.safety === filter)
    .filter((i) => !q || `${i.code} ${i.name} ${i.location} ${i.type}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.days_left - b.days_left);
  const upcoming = (items ?? []).filter((i) => i.days_left >= 0 && i.days_left <= 30).sort((a, b) => a.days_left - b.days_left).slice(0, 5);
  const toggle = (f: Safety) => setFilter(filter === f ? "all" : f);

  return (
    <>
      {scanning && <Scanner onCode={openScanned} onClose={() => setScanning(false)} />}

      <section className="home-top">
        <motion.div className="hero-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <p className="eyebrow">{new Date().toLocaleDateString("es-EC", { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1>{greeting()}, {profile.full_name.split(" ")[0]} 👋</h1>
          <p>{total ? `${profile.clinics.name} · ${total} equipos registrados` : profile.clinics.name}</p>
          <motion.button className="scan-btn" onClick={() => setScanning(true)} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}>
            <span className="scan-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
              <span className="scan-line" />
            </span>
            Escanear QR del equipo
          </motion.button>
          <form className="code-form" onSubmit={submitCode}>
            <label className="sr-only" htmlFor="code">Código del equipo</label>
            <input id="code" placeholder="Código (EQ-001)" value={typed} onChange={(e) => { setTyped(e.target.value.toUpperCase()); setTypedError(""); }} />
            <button className="btn">Abrir</button>
          </form>
          {typedError && <p className="error">{typedError}</p>}
        </motion.div>

        <motion.div className="card donut-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
          {total > 0 ? (
            <>
              <Donut counts={counts} active={filter} onPick={toggle} compliance={compliance} />
              <div className="legend">
                {(["not_safe", "due_soon", "safe"] as Safety[]).map((s) => (
                  <button key={s} aria-pressed={filter === s} onClick={() => toggle(s)}><i style={{ background: COLORS[s] }} />{SAFETY_LABEL[s]} · {counts[s]}</button>
                ))}
              </div>
            </>
          ) : <p className="muted" style={{ textAlign: "center" }}>Aquí verás el estado de tus equipos cuando los registres.</p>}
        </motion.div>
      </section>

      {error && <p className="error block">{error}</p>}

      {total > 0 && (
        <section className="kpis" aria-label="Resumen de la clínica">
          <Kpi tone="not_safe" emoji="⛔" label="No aptos para uso" value={counts.not_safe} active={filter === "not_safe"} onClick={() => toggle("not_safe")} />
          <Kpi tone="due_soon" emoji="⏳" label="Vencen en 7 días" value={counts.due_soon} active={filter === "due_soon"} onClick={() => toggle("due_soon")} />
          <Kpi tone="safe" emoji="✅" label="Aptos para uso" value={counts.safe} active={filter === "safe"} onClick={() => toggle("safe")} />
          <Kpi tone="brand" emoji="🛠️" label="Incidentes por revisar" value={incidents.length} onClick={() => document.getElementById("incidents")?.scrollIntoView({ behavior: "smooth" })} />
        </section>
      )}

      {counts.not_safe > 0 && (
        <motion.div className="alert" role="alert" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>
          <span className="pulse" />
          <span><strong>{counts.not_safe} {counts.not_safe > 1 ? "equipos no están aptos" : "equipo no está apto"} para uso.</strong> Realiza el mantenimiento antes de usarlo{counts.not_safe > 1 ? "s" : ""} con pacientes.</span>
        </motion.div>
      )}

      {(incidents.length > 0 || upcoming.length > 0) && (
        <div className="two-col">
          {incidents.length > 0 && (
            <section className="card" id="incidents">
              <h2>🛠️ Incidentes por revisar</h2>
              <ul className="mini-list">
                {incidents.map((i) => (
                  <li key={i.id}><Link to={`/e/${i.equipment.code}`}>
                    <span className="code">{i.equipment.code}</span>
                    <span className="grow">{i.description}<small>{i.ai_category ? `La IA sugiere: ${CATEGORY_LABEL[i.ai_category] ?? i.ai_category} · prioridad ${PRIORITY_LABEL[i.ai_priority ?? ""]?.toLowerCase() ?? "—"}` : "Falta clasificar"}</small></span>
                    <span className="pill">Revisar</span>
                  </Link></li>
                ))}
              </ul>
            </section>
          )}
          {upcoming.length > 0 && (
            <section className="card">
              <h2>📅 Próximos 30 días</h2>
              <ul className="timeline">
                {upcoming.map((i) => {
                  const d = new Date(i.next_maintenance + "T00:00:00");
                  return (
                    <li key={i.id} className={i.safety}><Link to={`/e/${i.code}`}>
                      <span className="date"><span><b>{d.getDate()}</b><small>{d.toLocaleDateString("es-EC", { month: "short" })}</small></span></span>
                      <span className="grow"><strong>{i.code}</strong> · {i.name}<small>{daysText(i.days_left)}</small></span>
                    </Link></li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      )}

      <section className="block">
        <div className="list-head">
          <h2>Equipos <span className="count">{shown.length}</span></h2>
          <Link className="btn small" to="/new">+ Agregar equipo</Link>
        </div>
        {total > 0 && (
          <div className="toolbar">
            <input className="search" placeholder="🔎 Buscar por código, nombre o ubicación" value={q} onChange={(e) => setQ(e.target.value)} />
            {filter !== "all" && <button className="chip active" onClick={() => setFilter("all")}>{SAFETY_LABEL[filter]} ✕</button>}
          </div>
        )}
        {items === null && !error && <div className="skeleton-list">{[0, 1, 2].map((i) => <div key={i} className="skeleton" />)}</div>}
        {items && total === 0 && (
          <div className="empty">
            <div className="empty-art">🏥</div>
            <h3>Tu clínica aún no tiene equipos</h3>
            <p className="muted">Agrega tu primer equipo, o carga 5 equipos de ejemplo para probar BioTrack.</p>
            <div className="row center">
              <Link className="btn" to="/new">Agregar equipo</Link>
              <button className="btn ghost" onClick={addSample}>✨ Cargar equipos de ejemplo</button>
            </div>
          </div>
        )}
        {items && total > 0 && shown.length === 0 && <p className="muted">No hay equipos con ese filtro.</p>}
        <motion.ul className="eq-grid" variants={grid} initial="hidden" animate="show" key={`${filter}-${q}-${total}`}>
          {shown.map((i) => (
            <motion.li key={i.id} variants={item} whileHover={{ y: -4 }}>
              <Link to={`/e/${i.code}`} className={`eq-card ${i.safety}`}>
                <div className="eq-card-top">
                  <span className="eq-icon">{typeIcon(i.type)}</span>
                  <div className="grow"><div className="code">{i.code}</div><div className="name">{i.name}</div></div>
                </div>
                <StatusBadge safety={i.safety} />
                <div className="loc">📍 {i.location || "Sin ubicación"}</div>
                <div className="due-line"><span>Próximo: {formatDate(i.next_maintenance)}</span><b>{daysText(i.days_left)}</b></div>
              </Link>
            </motion.li>
          ))}
        </motion.ul>
      </section>
    </>
  );
}

function Kpi({ tone, emoji, label, value, active, onClick }: { tone: string; emoji: string; label: string; value: number; active?: boolean; onClick: () => void }) {
  const [shown, setShown] = useState(0);
  useEffect(() => { const c = animate(0, value, { duration: 0.8, onUpdate: (v) => setShown(Math.round(v)) }); return () => c.stop(); }, [value]);
  return (
    <motion.button className={`kpi ${tone}`} aria-pressed={active} onClick={onClick} whileHover={{ y: -4 }} whileTap={{ scale: 0.97 }}>
      <span className="kpi-emoji">{emoji}</span>
      <span className="kpi-value">{shown}</span>
      <span className="kpi-label">{label}</span>
    </motion.button>
  );
}

// Dona interactiva: al tocar un color se filtra la lista
function Donut({ counts, active, onPick, compliance }: { counts: Record<Safety, number>; active: Filter; onPick: (s: Safety) => void; compliance: number }) {
  const [hover, setHover] = useState<Safety | null>(null);
  const total = counts.safe + counts.due_soon + counts.not_safe;
  const R = 80, r = 54, cx = 95, cy = 95;
  let angle = -Math.PI / 2;
  const arcs = (["not_safe", "due_soon", "safe"] as Safety[]).filter((s) => counts[s] > 0).map((s) => {
    const sweep = (counts[s] / total) * Math.PI * 2;
    const a0 = angle, a1 = angle + sweep - (counts[s] === total ? 0.0001 : 0.03);
    angle += sweep;
    const p = (rad: number, rr: number) => `${cx + rr * Math.cos(rad)} ${cy + rr * Math.sin(rad)}`;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return { s, d: `M ${p(a0, R)} A ${R} ${R} 0 ${large} 1 ${p(a1, R)} L ${p(a1, r)} A ${r} ${r} 0 ${large} 0 ${p(a0, r)} Z` };
  });
  const focus = hover ?? (active !== "all" ? active : null);
  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 190 190" width="190" height="190" role="img" aria-label="Distribución del estado de los equipos">
        {arcs.map((a, i) => (
          <motion.path key={a.s} d={a.d} fill={COLORS[a.s]} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: focus && focus !== a.s ? 0.3 : 1, scale: focus === a.s ? 1.05 : 1 }}
            style={{ transformOrigin: "95px 95px" }} transition={{ delay: i * 0.08 }}
            onMouseEnter={() => setHover(a.s)} onMouseLeave={() => setHover(null)} onClick={() => onPick(a.s)} />
        ))}
      </svg>
      <div className="donut-center">
        {focus ? <><strong style={{ color: COLORS[focus] }}>{counts[focus]}</strong><span>{SAFETY_LABEL[focus]}</span></>
          : <><strong>{compliance}%</strong><span>en cumplimiento</span></>}
      </div>
    </div>
  );
}
