import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { api, publicUrl, type Equipment } from "../lib/api";

// Hoja de etiquetas QR para imprimir y pegar en todos los equipos
export default function LabelsPage() {
  const [items, setItems] = useState<(Equipment & { qr: string })[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ equipment: Equipment[] }>("/equipment")
      .then(async (r) => setItems(await Promise.all(r.equipment.map(async (e) => ({ ...e, qr: await QRCode.toDataURL(publicUrl(e.code), { margin: 1, width: 300 }) })))))
      .catch((e) => setError(e.message));
  }, []);
  return (
    <>
      <div className="list-head no-print">
        <div><h1>Etiquetas QR</h1><p className="muted" style={{ margin: 0 }}>Imprime esta hoja, recorta las etiquetas y pega una en cada equipo.</p></div>
        <button className="btn" onClick={() => window.print()} disabled={!items?.length}>🖨️ Imprimir etiquetas</button>
      </div>
      {error && <p className="error">{error}</p>}
      {items?.length === 0 && <p className="muted">Primero agrega equipos para imprimir sus etiquetas.</p>}
      <div className="label-sheet">
        {items?.map((e) => (
          <div key={e.id} className="label-card">
            <img src={e.qr} alt={`QR ${e.code}`} />
            <div><strong className="code">{e.code}</strong><span>{e.name}</span><small>{e.location}</small><small className="scan-hint">Escanea con BioTrack</small></div>
          </div>
        ))}
      </div>
    </>
  );
}
