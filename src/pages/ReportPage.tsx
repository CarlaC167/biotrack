import { useEffect, useState } from "react";
import { api, CATEGORY_LABEL, formatDate, PRIORITY_LABEL, SAFETY_LABEL, todayLocal, type MonthReport } from "../lib/api";
import StatusDot from "../components/StatusDot";

// Reporte mensual para la gerencia y auditorías (imprimible / guardar como PDF)
export default function ReportPage() {
  const [month, setMonth] = useState(todayLocal().slice(0, 7));
  const [data, setData] = useState<MonthReport | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    api<MonthReport>(`/report?month=${month}`)
      .then((r) => { if (alive) { setData(r); setError(""); } })
      .catch((e) => alive && setError(e.message));
    return () => { alive = false; };
  }, [month]);

  const label = new Date(`${month}-01T00:00:00`).toLocaleDateString("es-EC", { month: "long", year: "numeric" });
  const eq = data?.equipment ?? [];
  const counts = { safe: 0, due_soon: 0, not_safe: 0 };
  eq.forEach((e) => counts[e.safety]++);
  const compliance = eq.length ? Math.round(((counts.safe + counts.due_soon) / eq.length) * 100) : 0;

  function exportCsv() {
    const rows = [["Código", "Nombre", "Tipo", "Ubicación", "Último mantenimiento", "Próximo mantenimiento", "Estado"],
      ...eq.map((e) => [e.code, e.name, e.type, e.location, e.last_maintenance, e.next_maintenance, SAFETY_LABEL[e.safety]])];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
    a.download = `biotrack-equipos-${month}.csv`; a.click();
  }

  return (
    <>
      <div className="list-head no-print">
        <div><h1>Reporte mensual</h1><p className="muted small" style={{ margin: 0 }}>Para la gerencia y las auditorías.</p></div>
        <div className="row">
          <input type="month" value={month} max={todayLocal().slice(0, 7)} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label="Mes" />
          <button className="btn ghost" onClick={exportCsv} disabled={!data}>⬇️ Exportar CSV</button>
          <button className="btn" onClick={() => window.print()} disabled={!data}>🖨️ Imprimir / Guardar PDF</button>
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      {!data && !error && <div className="skeleton" style={{ height: 300 }} />}
      {data && (
        <article className="report">
          <header className="report-head">
            <div>
              <p className="eyebrow">BioTrack · Reporte de mantenimiento de equipos</p>
              <h2>{data.clinic}</h2>
              <p className="muted" style={{ textTransform: "capitalize" }}>{label} · generado el {formatDate(data.generatedOn)}</p>
            </div>
            <div className="report-score"><strong className="grad-text">{compliance}%</strong><span>equipos en cumplimiento</span></div>
          </header>

          <div className="report-kpis">
            <div><strong>{eq.length}</strong><span>Equipos</span></div>
            <div className="safe"><strong>{counts.safe}</strong><span>Aptos para uso</span></div>
            <div className="due_soon"><strong>{counts.due_soon}</strong><span>Por vencer</span></div>
            <div className="not_safe"><strong>{counts.not_safe}</strong><span>No aptos</span></div>
            <div><strong>{data.logs.length}</strong><span>Mantenimientos del mes</span></div>
            <div><strong>{data.incidents.length}</strong><span>Incidentes del mes</span></div>
          </div>

          <h3>📋 Estado actual de los equipos</h3>
          <div className="table-wrap"><table>
            <thead><tr><th>Estado</th><th>Código</th><th>Nombre</th><th>Ubicación</th><th>Último</th><th>Próximo</th></tr></thead>
            <tbody>{eq.map((e) => (
              <tr key={e.id}><td><StatusDot safety={e.safety} /> {SAFETY_LABEL[e.safety]}</td><td className="code">{e.code}</td><td>{e.name}</td><td>{e.location || "—"}</td><td>{formatDate(e.last_maintenance)}</td><td>{formatDate(e.next_maintenance)}</td></tr>
            ))}</tbody>
          </table></div>

          <h3>🔧 Mantenimientos realizados en {label}</h3>
          {data.logs.length === 0 ? <p className="muted">No se registraron mantenimientos este mes.</p> : (
            <div className="table-wrap"><table>
              <thead><tr><th>Fecha</th><th>Código</th><th>Nombre</th><th>Notas</th></tr></thead>
              <tbody>{data.logs.map((l, i) => <tr key={i}><td>{formatDate(l.performed_on)}</td><td className="code">{l.equipment.code}</td><td>{l.equipment.name}</td><td className="wrap">{l.notes || "—"}</td></tr>)}</tbody>
            </table></div>
          )}

          <h3>🚨 Incidentes reportados en {label}</h3>
          {data.incidents.length === 0 ? <p className="muted">No se reportaron incidentes este mes.</p> : (
            <div className="table-wrap"><table>
              <thead><tr><th>Fecha</th><th>Código</th><th>Descripción</th><th>Clasificación</th><th>Estado</th></tr></thead>
              <tbody>{data.incidents.map((n, i) => (
                <tr key={i}><td>{new Date(n.created_at).toLocaleDateString("es-EC")}</td><td className="code">{n.equipment.code}</td><td className="wrap">{n.description}</td>
                  <td>{n.category ? `${CATEGORY_LABEL[n.category] ?? n.category} · ${PRIORITY_LABEL[n.priority ?? ""] ?? ""}` : n.ai_category ? `IA: ${CATEGORY_LABEL[n.ai_category] ?? n.ai_category}` : "—"}</td>
                  <td>{n.status === "confirmed" ? "Confirmado" : "Por revisar"}</td></tr>
              ))}</tbody>
            </table></div>
          )}
          <p className="report-foot">“No apto para uso” significa que el mantenimiento programado está vencido. Fechas en hora de Ecuador.</p>
        </article>
      )}
    </>
  );
}
