import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

// Ilustración animada: un técnico escanea el QR de un monitor y el estado pasa de "No apto" a "Apto"
const STEPS = [
  { text: "No apto para uso", icon: "⛔", bg: "#FDECEC", fg: "#DC2626" },
  { text: "En mantenimiento…", icon: "🔧", bg: "#FFF4E0", fg: "#D97706" },
  { text: "Apto para uso", icon: "✓", bg: "#E8F7EE", fg: "#16A34A" },
];

export default function TechnicianScene() {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (reduce) { setStep(2); return; }
    const id = setInterval(() => setStep((s) => (s + 1) % STEPS.length), 2200);
    return () => clearInterval(id);
  }, [reduce]);
  const st = STEPS[step];
  const skin = "#F1C3A1", uniform = "#0D9488", pants = "#1E3A5F";

  return (
    <svg viewBox="0 0 440 340" className="tech-scene" role="img" aria-label="Un técnico escanea el código QR de un monitor y el equipo pasa a estar apto para uso">
      <defs>
        <radialGradient id="ts-bg" cx="50%" cy="55%" r="55%"><stop offset="0" stopColor="#CCFBF1" /><stop offset="1" stopColor="#CCFBF1" stopOpacity="0" /></radialGradient>
        <linearGradient id="ts-uni" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#14B8A6" /><stop offset="1" stopColor={uniform} /></linearGradient>
        <linearGradient id="ts-beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#5EEAD4" stopOpacity="0.9" /><stop offset="1" stopColor="#5EEAD4" stopOpacity="0.15" /></linearGradient>
      </defs>

      <circle cx="220" cy="190" r="160" fill="url(#ts-bg)" />
      <ellipse cx="220" cy="322" rx="170" ry="10" fill="#0F1E2E" opacity="0.07" />

      {/* Destellos */}
      {[[60, 70], [400, 110], [250, 40], [40, 230]].map(([x, y], i) => (
        <motion.path key={i} d={`M${x} ${y - 8} L${x + 2} ${y - 2} L${x + 8} ${y} L${x + 2} ${y + 2} L${x} ${y + 8} L${x - 2} ${y + 2} L${x - 8} ${y} L${x - 2} ${y - 2}Z`}
          fill={i % 2 ? "#2563EB" : "#14B8A6"} animate={reduce ? undefined : { opacity: [0.2, 1, 0.2], scale: [0.7, 1.1, 0.7] }}
          style={{ transformOrigin: `${x}px ${y}px` }} transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.5 }} />
      ))}

      {/* ---------- Monitor en su carro ---------- */}
      <rect x="300" y="300" width="100" height="10" rx="5" fill="#94A3B8" />
      <circle cx="310" cy="316" r="7" fill="#475569" /><circle cx="390" cy="316" r="7" fill="#475569" />
      <rect x="346" y="200" width="8" height="102" rx="4" fill="#94A3B8" />
      <rect x="290" y="118" width="120" height="88" rx="14" fill="#0F1E2E" />
      <rect x="300" y="128" width="100" height="64" rx="8" fill="#0B2530" />
      <motion.path d="M304 162 h18 l6 -14 l7 28 l6 -18 l5 4 h14 l6 -14 l7 28 l6 -18 l5 4 h16" fill="none" stroke="#5EEAD4" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
        strokeDasharray="200" animate={reduce ? undefined : { strokeDashoffset: [200, 0] }} transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }} />
      <text x="392" y="141" textAnchor="end" fontSize="10" fontWeight="700" fill="#5EEAD4">72 lpm</text>
      <circle cx="306" cy="198" r="3" fill={st.fg} />
      {/* Etiqueta QR colgante */}
      <g>
        <line x1="350" y1="206" x2="350" y2="214" stroke="#94A3B8" strokeWidth="2" />
        <rect x="328" y="212" width="44" height="34" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
        {[[333, 217], [356, 217], [333, 232]].map(([x, y], i) => <rect key={i} x={x} y={y} width="10" height="10" rx="1.5" fill="#0F1E2E" />)}
        <rect x="347" y="232" width="4" height="4" fill="#0F1E2E" /><rect x="356" y="236" width="6" height="4" fill="#0F1E2E" /><rect x="362" y="230" width="4" height="4" fill="#0F1E2E" />
      </g>

      {/* Haz del escáner del celular a la etiqueta */}
      <motion.polygon points="256,120 330,214 330,244" fill="url(#ts-beam)"
        animate={reduce ? undefined : { opacity: [0.35, 0.9, 0.35] }} transition={{ duration: 1.4, repeat: Infinity }} />

      {/* ---------- Técnico ---------- */}
      <ellipse cx="112" cy="318" rx="17" ry="7" fill="#1E293B" /><ellipse cx="150" cy="318" rx="17" ry="7" fill="#1E293B" />
      <rect x="102" y="228" width="22" height="88" rx="10" fill={pants} />
      <rect x="138" y="228" width="22" height="88" rx="10" fill={pants} />
      {/* brazo de atrás */}
      <motion.g style={{ transformOrigin: "102px 152px" }} animate={reduce ? undefined : { rotate: [0, 4, 0] }} transition={{ duration: 3, repeat: Infinity }}>
        <rect x="88" y="148" width="20" height="78" rx="10" fill="url(#ts-uni)" />
        <circle cx="98" cy="230" r="10" fill={skin} />
      </motion.g>
      {/* torso */}
      <rect x="92" y="138" width="80" height="102" rx="30" fill="url(#ts-uni)" />
      <path d="M118 140 l13 16 l13 -16" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinejoin="round" />
      <rect x="146" y="176" width="16" height="20" rx="3" fill="#FFFFFF" /><rect x="149" y="181" width="10" height="3" rx="1.5" fill="#14B8A6" /><rect x="149" y="187" width="7" height="2" rx="1" fill="#CBD5E1" />
      {/* cabeza */}
      <rect x="122" y="122" width="18" height="20" rx="6" fill={skin} />
      <motion.g animate={reduce ? undefined : { rotate: [0, 3, 0] }} style={{ transformOrigin: "131px 128px" }} transition={{ duration: 3.4, repeat: Infinity }}>
        <circle cx="131" cy="102" r="30" fill={skin} />
        <path d="M101 100 q2 -34 34 -32 q26 2 26 30 q-8 -14 -26 -16 q-20 -2 -34 18z" fill="#3B2F2A" />
        <circle cx="141" cy="104" r="3" fill="#1E293B" /><circle cx="155" cy="103" r="3" fill="#1E293B" />
        <path d="M143 116 q7 6 13 0" fill="none" stroke="#B45309" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="160" cy="111" r="4" fill="#FCA5A5" opacity="0.6" />
      </motion.g>
      {/* brazo que sostiene el celular */}
      <motion.g style={{ transformOrigin: "160px 152px" }} animate={reduce ? undefined : { rotate: [0, -3, 0] }} transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}>
        <path d="M160 152 L200 172 L236 140" fill="none" stroke="url(#ts-uni)" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="238" cy="138" r="10" fill={skin} />
        <g transform="rotate(-18 246 122)">
          <rect x="236" y="104" width="22" height="38" rx="5" fill="#0F1E2E" />
          <rect x="239" y="108" width="16" height="28" rx="3" fill="#5EEAD4" opacity="0.85" />
          <motion.rect x="239" width="16" height="2" fill="#FFFFFF" animate={reduce ? undefined : { y: [110, 132, 110] }} transition={{ duration: 1.4, repeat: Infinity }} />
        </g>
      </motion.g>

      {/* ---------- Globo de estado ---------- */}
      <AnimatePresence mode="wait">
        <motion.g key={step} initial={{ opacity: 0, y: 10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }}
          style={{ transformOrigin: "350px 82px" }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
          <rect x="262" y="58" width="176" height="44" rx="22" fill={st.bg} stroke={st.fg} strokeOpacity="0.35" />
          <path d="M342 102 l8 10 l8 -10z" fill={st.bg} />
          <circle cx="286" cy="80" r="14" fill={st.fg} />
          <text x="286" y="85" textAnchor="middle" fontSize="14" fontWeight="800" fill="#FFFFFF">{st.icon === "✓" ? "✓" : ""}</text>
          {st.icon !== "✓" && <text x="286" y="85" textAnchor="middle" fontSize="13">{st.icon}</text>}
          <text x="306" y="85" fontSize="13" fontWeight="800" fill={st.fg} fontFamily="Plus Jakarta Sans, system-ui, sans-serif">{st.text}</text>
        </motion.g>
      </AnimatePresence>
    </svg>
  );
}
