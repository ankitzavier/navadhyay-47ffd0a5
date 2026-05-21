import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';

/* ------------------------------------------------------------------ */
/* Three inline SVG mini-scenes. Pure SVG + framer-motion — no Lottie. */
/* ------------------------------------------------------------------ */

const accent = 'hsl(var(--accent))';
const fg = 'hsl(var(--foreground))';
const muted = 'hsl(var(--muted-foreground))';
const card = 'hsl(var(--card))';

/** Scene 1 — student reading at a desk with pulsing lamp glow */
const SceneStudent = () => (
  <svg viewBox="0 0 320 260" className="w-full h-full" aria-hidden>
    {/* lamp glow */}
    <motion.circle
      cx={90} cy={70} r={50} fill={accent} opacity={0.18}
      animate={{ opacity: [0.12, 0.28, 0.12], r: [46, 56, 46] }}
      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
    />
    {/* desk */}
    <rect x={30} y={180} width={260} height={6} fill={fg} opacity={0.85} />
    <rect x={50} y={186} width={6} height={50} fill={fg} opacity={0.6} />
    <rect x={264} y={186} width={6} height={50} fill={fg} opacity={0.6} />
    {/* lamp */}
    <line x1={90} y1={60} x2={90} y2={180} stroke={fg} strokeWidth={3} />
    <path d="M70 60 L110 60 L100 35 L80 35 Z" fill={accent} />
    {/* book */}
    <rect x={130} y={170} width={120} height={12} fill={card} stroke={fg} strokeWidth={2} />
    <line x1={190} y1={170} x2={190} y2={182} stroke={fg} strokeWidth={1.5} />
    {/* student */}
    <circle cx={200} cy={120} r={22} fill={fg} />
    <path d="M178 142 Q200 138 222 142 L232 172 Q200 178 168 172 Z" fill={accent} />
    {/* arm reaching to book */}
    <path d="M180 158 Q170 168 175 178" stroke={fg} strokeWidth={4} strokeLinecap="round" fill="none" />
    {/* sparkle */}
    <motion.g animate={{ opacity: [0, 1, 0], scale: [0.6, 1.2, 0.6] }} transition={{ duration: 1.8, repeat: Infinity }}>
      <path d="M250 80 L253 90 L263 93 L253 96 L250 106 L247 96 L237 93 L247 90 Z" fill={accent} />
    </motion.g>
  </svg>
);

/** Scene 2 — library owner with QR badge over a seat grid */
const SceneLibraryOwner = () => (
  <svg viewBox="0 0 320 260" className="w-full h-full" aria-hidden>
    {/* seat grid */}
    {Array.from({ length: 3 }).map((_, r) =>
      Array.from({ length: 5 }).map((_, c) => {
        const states = [accent, accent, muted, accent, muted, accent, muted, accent, accent, accent, accent, muted, accent, accent, accent];
        const idx = r * 5 + c;
        return (
          <motion.rect
            key={`${r}-${c}`}
            x={30 + c * 30} y={30 + r * 28} width={22} height={20} rx={3}
            fill={states[idx]} opacity={states[idx] === muted ? 0.25 : 0.75}
            initial={{ opacity: 0 }} animate={{ opacity: states[idx] === muted ? 0.25 : 0.75 }}
            transition={{ delay: idx * 0.04 }}
          />
        );
      })
    )}
    {/* owner */}
    <circle cx={230} cy={155} r={22} fill={fg} />
    <path d="M208 177 Q230 173 252 177 L262 230 Q230 236 198 230 Z" fill={accent} />
    {/* QR badge */}
    <motion.g
      animate={{ y: [0, -4, 0] }} transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
    >
      <rect x={80} y={150} width={70} height={70} rx={6} fill={card} stroke={fg} strokeWidth={2} />
      {/* QR corner markers */}
      <rect x={88} y={158} width={14} height={14} fill={fg} />
      <rect x={128} y={158} width={14} height={14} fill={fg} />
      <rect x={88} y={198} width={14} height={14} fill={fg} />
      <rect x={108} y={178} width={6} height={6} fill={fg} />
      <rect x={120} y={188} width={6} height={6} fill={fg} />
      <rect x={130} y={200} width={6} height={6} fill={fg} />
    </motion.g>
  </svg>
);

/** Scene 3 — PG owner holding a "Room available" sign */
const ScenePgOwner = () => (
  <svg viewBox="0 0 320 260" className="w-full h-full" aria-hidden>
    {/* building */}
    <rect x={30} y={70} width={120} height={160} fill={card} stroke={fg} strokeWidth={2} />
    <polygon points="30,70 90,30 150,70" fill={accent} opacity={0.85} />
    {/* windows */}
    {[0, 1, 2].map((r) =>
      [0, 1].map((c) => (
        <rect key={`w-${r}-${c}`} x={48 + c * 50} y={90 + r * 42} width={28} height={28} fill={accent} opacity={r === 1 && c === 0 ? 1 : 0.35} stroke={fg} />
      ))
    )}
    {/* owner */}
    <circle cx={230} cy={120} r={22} fill={fg} />
    <path d="M208 142 Q230 138 252 142 L262 210 Q230 216 198 210 Z" fill={accent} />
    {/* sign */}
    <motion.g
      animate={{ rotate: [-2, 2, -2] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
      style={{ transformOrigin: '230px 175px' }}
    >
      <rect x={180} y={165} width={110} height={36} rx={4} fill={card} stroke={fg} strokeWidth={2} />
      <text x={235} y={188} textAnchor="middle" fontFamily="Karla, sans-serif" fontSize={12} fontWeight={700} fill={fg}>
        ROOM AVAILABLE
      </text>
    </motion.g>
  </svg>
);

/* ------------------------------------------------------------------ */

const scenes = [
  { id: 'student', node: <SceneStudent />, label: 'For students', sub: 'Seats, notes, study tools.' },
  { id: 'library', node: <SceneLibraryOwner />, label: 'For library owners', sub: 'QR attendance, live seat map.' },
  { id: 'pg', node: <ScenePgOwner />, label: 'For PG & coaching', sub: 'List rooms, batches — no broker.' },
];

const RotatingCharacters = () => {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((p) => (p + 1) % scenes.length), 3500);
    return () => clearInterval(t);
  }, []);
  const s = scenes[i];

  return (
    <div className="relative w-full">
      <div className="relative aspect-[5/4] w-full rounded-2xl border border-border bg-gradient-hero overflow-hidden shadow-luxe">
        {/* soft indigo blob */}
        <div className="absolute -top-10 -right-10 w-56 h-56 rounded-full bg-accent/15 blur-3xl" />
        <AnimatePresence mode="wait">
          <motion.div
            key={s.id}
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.98 }}
            transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
            className="absolute inset-0 p-6 flex items-center justify-center"
          >
            {s.node}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* caption */}
      <div className="mt-4 h-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={s.id + '-cap'}
            initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.35 }}
          >
            <div className="text-[0.65rem] uppercase tracking-[0.3em] text-accent">{s.label}</div>
            <div className="font-display italic text-lg leading-tight mt-1">{s.sub}</div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* dots */}
      <div className="mt-3 flex gap-1.5">
        {scenes.map((sc, idx) => (
          <button
            key={sc.id}
            onClick={() => setI(idx)}
            className={`h-1.5 rounded-full transition-all ${idx === i ? 'w-8 bg-accent' : 'w-3 bg-border'}`}
            aria-label={sc.label}
          />
        ))}
      </div>
    </div>
  );
};

export default RotatingCharacters;
