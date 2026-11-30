import { useState } from "react";
import { NavLink, Link } from "react-router-dom";
import { setVoice, voiceOn } from "../lib/api";

// Logo: etiqueta de equipo con una línea de pulso que termina en ✓
export const Logo = ({ size = 32 }: { size?: number }) => (
  <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
    <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#14B8A6" /><stop offset="1" stopColor="#2563EB" /></linearGradient></defs>
    <path d="M12 4h30l18 18v30a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8V12a8 8 0 0 1 8-8z" fill="url(#lg)" />
    <circle cx="45" cy="17" r="4" fill="#fff" opacity="0.9" />
    <path d="M11 38h8l4-9 6 16 5-11h4l5 6 10-13" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const ICONS = {
  list: "M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v5H4zM13 14h7v5h-7z",
  report: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6",
  qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18h2",
};
const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;

export default function Header({ clinic, name }: { clinic: string; name: string }) {
  const [voice, setV] = useState(voiceOn());
  const links = [
    { to: "/", label: "Equipos", icon: ICONS.list, end: true },
    { to: "/report", label: "Reporte", icon: ICONS.report },
    { to: "/labels", label: "Etiquetas QR", icon: ICONS.qr },
  ];
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <>
      <header className="topbar no-print">
        <Link to="/" className="brand" aria-label="BioTrack, inicio"><Logo /><span>BioTrack</span></Link>
        <nav className="topnav" aria-label="Principal">
          {links.map((l) => <NavLink key={l.to} to={l.to} end={l.end}><Icon d={l.icon} />{l.label}</NavLink>)}
        </nav>
        <div className="top-actions">
          <button className="icon-btn" aria-pressed={voice} title="Leer el estado de los equipos en voz alta"
            onClick={() => { setVoice(!voice); setV(!voice); }}>{voice ? "🔊" : "🔇"}<span className="sr-only">Voz</span></button>
          <Link to="/clinic" className="clinic-chip" title="Mi clínica"><span className="avatar">{initials}</span><span>{clinic}</span></Link>
        </div>
      </header>
      <nav className="bottomnav no-print" aria-label="Principal">
        {links.map((l) => <NavLink key={l.to} to={l.to} end={l.end}><Icon d={l.icon} /><span>{l.label}</span></NavLink>)}
      </nav>
    </>
  );
}
