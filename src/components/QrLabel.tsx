import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { publicUrl, type Equipment } from "../lib/api";

// Etiqueta QR para imprimir y pegar en el equipo
export default function QrLabel({ equipment }: { equipment: Equipment }) {
  const [src, setSrc] = useState("");
  const url = publicUrl(equipment.code);
  useEffect(() => { QRCode.toDataURL(url, { margin: 1, width: 360 }).then(setSrc); }, [url]);
  const printOne = () => { document.body.classList.add("print-label"); window.print(); document.body.classList.remove("print-label"); };
  return (
    <section className="card stack">
      <h2>Etiqueta QR</h2>
      <div className="qr-label printable">
        {src && <img src={src} alt={`Código QR de ${equipment.code}`} width={130} height={130} />}
        <div><strong className="code">{equipment.code}</strong><span>{equipment.name}</span><small>Escanea con BioTrack</small></div>
      </div>
      <div className="row">
        <button className="btn ghost small" onClick={printOne}>🖨️ Imprimir etiqueta</button>
        {src && <a className="btn ghost small" href={src} download={`${equipment.code}-qr.png`}>⬇️ Descargar QR</a>}
      </div>
    </section>
  );
}
