import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

// Ilustración animada: un técnico escanea el QR de un monitor y el estado cambia
const STATES = [
  { text: "No apto para uso", sub: "Mantenimiento vencido", icon: "⛔", bg: "#FDECEC", fg: "#DC2626" },
  { text: "Registrando…", sub: "Mantenimiento de hoy", icon: "🔧", bg: "#FFF4E0", fg: "#D97706" },
  { text: "Apto para uso", sub: "Próximo en 30 días", icon: "✅", bg: "#E8F7EE", fg: "#16A34A" },
];

export default function TechHero() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) { setI(2); return; }
    const id = setInterval(() => setI((n) => (n + 1) % STATES.length), 2600);
    return () => clearInterval(id);
  }, [reduce]);
  const st = STATES[i];
  const skin = "#F2C4A0", scrubs = "#0D9488", scrubsDark = "#0B7A70";

  return (
    <div className="tech-hero" aria-hidden="true">
      <svg viewBox="0 0 520 330" className="tech-svg">
        <defs>
          <linearGradient id="th-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#CCFBF1" /><stop offset="1" stopColor="#DBEAFE" /></linearGradient>
          <linearGradient id="th-beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#5EEAD4" stopOpacity="0.9" /><stop offset="1" stopColor="#5EEAD4" stopOpacity="0" /></linearGradient>
          <linearGradient id="th-screen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0F1E2E" /><stop offset="1" stopColor="#13324A" /></linearGradient>
        </defs>

        {/* fondo */}
        <ellipse cx="270" cy="170" rx="235" ry="150" fill="url(#th-bg)" />
        <ellipse cx="270" cy="312" rx="210" ry="12" fill="#0F1E2E" opacity="0.07" />
        {!reduce && <>
          <motion.circle cx="70" cy="70" r="6" fill="#2DD4BF" animate={{ y: [0, -10, 0] }} transition={{ duration: 3, repeat: Infinity }} />
          <motion.circle cx="470" cy="60" r="9" fill="#93C5FD" animate={{ y: [0, 12, 0] }} transition={{ duration: 4, repeat: Infinity }} />
          <motion.text x="445" y="275" fontSize="22" animate={{ rotate: [0, 15, 0] }} transition={{ duration: 3, repeat: Infinity }}>✨</motion.text>
        </>}

        {/* carro y monitor biomédico */}
        <rect x="372" y="200" width="10" height="92" rx="4" fill="#94A3B8" />
        <rect x="336" y="286" width="82" height="10" rx="5" fill="#64748B" />
        <circle cx="344" cy="302" r="8" fill="#334155" /><circle cx="410" cy="302" r="8" fill="#334155" />
        <rect x="318" y="112" width="120" height="96" rx="14" fill="#E2E8F0" />
        <rect x="328" y="122" width="100" height="70" rx="8" fill="url(#th-screen)" />
        <motion.path d="M334 160 h18 l6 -14 l8 30 l7 -24 l5 8 h22 l5 -10 l6 18 l5 -8 h10" fill="none" stroke="#34D399" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
          initial={{ pathLength: 0 }} animate={reduce ? { pathLength: 1 } : { pathLength: [0, 1, 1] , opacity: [1, 1, 0.3] }} transition={{ duration: 1.8, repeat: Infinity, ease: "linear" }} />
        <text x="334" y="136" fontSize="10" fill="#94A3B8" fontWeight="700">ECG</text>
        <text x="398" y="137" fontSize="12" fill="#34D399" fontWeight="800">72 ♥</text>
        <rect x="406" y="196" width="22" height="6" rx="3" fill="#CBD5E1" />
        {/* etiqueta QR pegada al monitor */}
        <g transform="translate(440 140)">
          <rect width="34" height="40" rx="5" fill="#fff" stroke="#CBD5E1" />
          <rect x="6" y="5" width="22" height="22" fill="none" stroke="#0F1E2E" strokeWidth="3" />
          <rect x="11" y="10" width="5" height="5" fill="#0F1E2E" /><rect x="18" y="17" width="5" height="5" fill="#0F1E2E" />
          <text x="17" y="36" fontSize="7" textAnchor="middle" fontWeight="800" fill="#0F1E2E">EQ-002</text>
        </g>

        {/* técnico */}
        <motion.g animate={reduce ? {} : { y: [0, -3, 0] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}>
          {/* piernas */}
          <rect x="128" y="226" width="22" height="70" rx="10" fill="#1E3A5F" />
          <rect x="156" y="226" width="22" height="70" rx="10" fill="#1E3A5F" />
          <rect x="122" y="290" width="32" height="12" rx="6" fill="#0F1E2E" /><rect x="152" y="290" width="32" height="12" rx="6" fill="#0F1E2E" />
          {/* cuerpo (uniforme) */}
          <path d="M114 160 q39 -22 78 0 v74 q-39 10 -78 0z" fill={scrubs} />
          <path d="M139 146 l14 22 l14 -22" fill={scrubsDark} />
          {/* credencial */}
          <rect x="166" y="184" width="18" height="24" rx="3" fill="#fff" />
          <rect x="169" y="188" width="12" height="7" rx="2" fill="#93C5FD" />
          <rect x="169" y="198" width="12" height="2.5" rx="1" fill="#CBD5E1" />
          {/* brazo izquierdo */}
          <rect x="104" y="166" width="20" height="62" rx="10" fill={scrubs} />
          <circle cx="114" cy="230" r="9" fill={skin} />
          {/* cabeza */}
          <rect x="145" y="130" width="16" height="16" rx="4" fill={skin} />
          <circle cx="153" cy="112" r="26" fill={skin} />
          <path d="M126 108 q2 -32 30 -30 q26 2 24 30 q-6 -14 -24 -16 q-18 0 -30 16z" fill="#3B2A20" />
          <circle cx="162" cy="113" r="3" fill="#0F1E2E" />
          <path d="M160 124 q6 4 11 -1" stroke="#0F1E2E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <ellipse cx="170" cy="120" rx="4" ry="2.5" fill="#F9A8A8" opacity="0.7" />
          {/* brazo derecho extendido con el celular */}
          <motion.g style={{ originX: 0.05, originY: 0.5 }} animate={reduce ? {} : { rotate: [0, -2, 0] }} transition={{ duration: 2.6, repeat: Infinity }}>
            <rect x="182" y="164" width="80" height="20" rx="10" fill={scrubs} />
            <circle cx="266" cy="174" r="10" fill={skin} />
            <rect x="262" y="150" width="26" height="44" rx="6" fill="#0F1E2E" />
            <rect x="265" y="155" width="20" height="32" rx="3" fill="#5EEAD4" opacity="0.85" />
            {/* haz de escaneo hacia el QR */}
            {!reduce && <motion.path d="M288 162 L440 146 L440 182 L288 178 Z" fill="url(#th-beam)"
              animate={{ opacity: [0.15, 0.85, 0.15] }} transition={{ duration: 1.3, repeat: Infinity }} />}
          </motion.g>
        </motion.g>
      </svg>

      {/* burbuja de estado que cambia */}
      <AnimatePresence mode="wait">
        <motion.div key={i} className="tech-status" style={{ background: st.bg, color: st.fg }}
          initial={{ opacity: 0, y: 10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.95 }} transition={{ duration: 0.3 }}>
          <span className="tech-status-icon">{st.icon}</span>
          <span><b>{st.text}</b><small>EQ-002 · {st.sub}</small></span>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
