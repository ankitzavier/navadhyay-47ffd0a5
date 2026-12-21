import { useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Play, Pause } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  remainingMs: number;
  totalMs: number;
  running: boolean;
  onToggleRun: () => void;
  /** Last 7 days of focused minutes for the tiny chart. */
  weekData?: number[];
}

const pad = (n: number) => String(n).padStart(2, '0');

// Coffee cup that drains as the break progresses.
const CoffeeDrink = ({ pct, sips }: { pct: number; sips: number }) => {
  // pct: 0 = full cup, 100 = empty
  const fillPct = Math.max(0, 100 - pct);
  return (
    <svg viewBox="0 0 260 260" className="w-full h-full">
      <defs>
        <linearGradient id="coffeeGrad" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#6b3a1e" />
          <stop offset="100%" stopColor="#3a1d0c" />
        </linearGradient>
        <clipPath id="cupBody">
          <path d="M75 110 L85 200 Q85 218 110 218 L150 218 Q175 218 175 200 L185 110 Z" />
        </clipPath>
      </defs>
      {/* Steam */}
      {fillPct > 5 && [0, 1, 2].map((i) => (
        <motion.path
          key={i}
          d={`M${110 + i * 18} 90 Q${100 + i * 18} 65 ${118 + i * 18} 40 Q${130 + i * 18} 18 ${112 + i * 18} -5`}
          stroke="rgba(255,255,255,0.45)" strokeWidth="2.5" strokeLinecap="round" fill="none"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: [0, 0.6, 0] }}
          transition={{ duration: 2.8, repeat: Infinity, delay: i * 0.6, ease: 'easeOut' }}
        />
      ))}
      {/* Saucer */}
      <ellipse cx="130" cy="232" rx="90" ry="8" fill="rgba(255,255,255,0.12)" />
      <ellipse cx="130" cy="226" rx="82" ry="10" fill="#e8d9c2" />
      {/* Cup */}
      <path d="M75 110 L85 200 Q85 218 110 218 L150 218 Q175 218 175 200 L185 110 Z"
        fill="#fafafa" stroke="#4a2e18" strokeWidth="2.5" />
      <ellipse cx="130" cy="110" rx="55" ry="9" fill="#ffffff" stroke="#4a2e18" strokeWidth="2.5" />
      {/* Coffee liquid */}
      <g clipPath="url(#cupBody)">
        <motion.rect
          x="70" width="120"
          fill="url(#coffeeGrad)"
          animate={{ y: 110 + (110 * pct) / 100, height: 110 - (110 * pct) / 100 + 4 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
        {/* foam ripple */}
        {fillPct > 2 && (
          <motion.ellipse cx="130" rx="52" ry="3" fill="#e6c9a1"
            animate={{ cy: 110 + (110 * pct) / 100 + 1 }} transition={{ duration: 0.9 }}
          />
        )}
      </g>
      {/* Handle */}
      <path d="M185 130 Q215 138 215 165 Q215 188 185 188" fill="none" stroke="#4a2e18" strokeWidth="5" strokeLinecap="round" />
      {/* Sips badge */}
      <g>
        <circle cx="218" cy="40" r="22" fill="#0f1b3d" />
        <text x="218" y="46" textAnchor="middle" fill="#fde68a" fontSize="18" fontWeight="700">{sips}</text>
        <text x="218" y="70" textAnchor="middle" fill="rgba(255,255,255,0.7)" fontSize="9">sips</text>
      </g>
    </svg>
  );
};

const SparkBars = ({ data }: { data: number[] }) => {
  const max = Math.max(1, ...data);
  return (
    <div className="flex items-end gap-1 h-12">
      {data.map((v, i) => (
        <motion.div
          key={i}
          initial={{ height: 0 }}
          animate={{ height: `${(v / max) * 100}%` }}
          transition={{ duration: 0.7, delay: i * 0.06 }}
          className={`flex-1 rounded-sm ${i === data.length - 1 ? 'bg-amber-300' : 'bg-white/30'}`}
          style={{ minWidth: 8 }}
          title={`${v} min`}
        />
      ))}
    </div>
  );
};

const BreakOverlay = ({ open, onClose, remainingMs, totalMs, running, onToggleRun, weekData = [] }: Props) => {
  const wakeRef = useRef<any>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    (async () => { try { wakeRef.current = await (navigator as any).wakeLock?.request('screen'); } catch {} })();
    return () => {
      window.removeEventListener('keydown', onKey);
      try { wakeRef.current?.release?.(); } catch {}
    };
  }, [open, onClose]);

  const pct = totalMs > 0 ? Math.min(100, ((totalMs - remainingMs) / totalMs) * 100) : 0;
  const sips = Math.min(7, Math.floor(pct / 14));
  const sec = Math.max(0, Math.floor(remainingMs / 1000));
  const mm = pad(Math.floor(sec / 60));
  const ss = pad(sec % 60);

  const week = useMemo(() => (weekData.length ? weekData : [0, 0, 0, 0, 0, 0, 0]).slice(-7), [weekData]);

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden"
        style={{ background: 'radial-gradient(ellipse at top, #2b1810 0%, #120a06 60%, #050302 100%)' }}
      >
        {/* Table scene backdrop */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#1a0f08] to-transparent" />
        <div aria-hidden className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[520px] h-[520px] rounded-full bg-amber-500/10 blur-[140px]" />
        </div>

        <button onClick={onClose} aria-label="Close break"
          className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 text-white/80 inline-flex items-center justify-center backdrop-blur-sm z-10">
          <X className="w-5 h-5" />
        </button>

        <p className="text-[11px] uppercase tracking-[0.35em] text-amber-200/80 mb-2 z-10">Break · sit back & sip</p>
        <h2 className="text-2xl sm:text-3xl font-bold text-white mb-6 z-10">Recharge, you earned it ☕</h2>

        {/* Animation */}
        <div className="relative w-[clamp(220px,55vw,360px)] aspect-square z-10">
          <CoffeeDrink pct={pct} sips={sips} />
        </div>

        {/* Timer */}
        <p className="mt-4 text-[clamp(48px,11vw,84px)] font-bold tabular-nums text-white drop-shadow-[0_4px_20px_rgba(252,211,77,0.25)] z-10">
          {mm}:{ss}
        </p>

        {/* Progress */}
        <div className="w-[min(420px,80vw)] h-1.5 bg-white/10 rounded-full overflow-hidden mt-2 z-10">
          <motion.div className="h-full bg-gradient-to-r from-amber-300 to-orange-400"
            initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.5 }} />
        </div>

        {/* Mini weekly chart */}
        <div className="mt-6 w-[min(420px,80vw)] z-10">
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-[10px] uppercase tracking-widest text-white/60">Last 7 days · focused minutes</p>
            <p className="text-[10px] text-white/40">today →</p>
          </div>
          <SparkBars data={week} />
        </div>

        {/* Controls */}
        <button
          onClick={onToggleRun}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm backdrop-blur-sm z-10"
        >
          {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {running ? 'Pause break' : 'Resume'}
        </button>
        <p className="mt-4 text-[10px] text-white/30 z-10">Press Esc to exit · Screen stays on</p>
      </motion.div>
    </AnimatePresence>
  );
};

export default BreakOverlay;
