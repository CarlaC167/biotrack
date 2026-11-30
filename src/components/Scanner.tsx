import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { codeFromScan } from "../lib/api";

// Lector de QR con la cámara trasera (requiere HTTPS)
export default function Scanner({ onCode, onClose }: { onCode: (code: string) => void; onClose: () => void }) {
  const [message, setMessage] = useState("Apunta la cámara a la etiqueta QR del equipo.");
  const done = useRef(false);

  useEffect(() => {
    const reader = new Html5Qrcode("qr-reader");
    reader
      .start({ facingMode: "environment" }, { fps: 10, qrbox: { width: 230, height: 230 } }, (text) => {
        if (done.current) return;
        const code = codeFromScan(text);
        if (!code) { setMessage("Ese QR no es una etiqueta de BioTrack."); return; }
        done.current = true;
        navigator.vibrate?.(120);
        reader.stop().catch(() => undefined).finally(() => onCode(code));
      }, () => undefined)
      .catch(() => setMessage("No se pudo abrir la cámara. Da permiso a la cámara o escribe el código."));
    return () => { if (reader.isScanning) reader.stop().catch(() => undefined); };
  }, [onCode]);

  return (
    <div className="scanner" role="dialog" aria-modal="true" aria-label="Escanear QR">
      <div className="scan-frame"><div id="qr-reader" /></div>
      <p>{message}</p>
      <button className="btn light" onClick={onClose}>Cerrar cámara</button>
    </div>
  );
}
