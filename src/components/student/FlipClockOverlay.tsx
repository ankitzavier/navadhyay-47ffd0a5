import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Play, Pause } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  remainingMs: number;
  phaseLabel: string;
  running: boolean;
  onToggleRun: () => void;
  cyclePct: number;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

const FlipCard = ({ value }: { value: string }) => {
  return (
    <div className="relative w-[clamp(70px,18vw,140px)] h-[clamp(100px,26vw,200px)] mx-1">
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-zinc-900 to-zinc-800 shadow-2xl overflow-hidden border border-white/5">
        {/* center divider */}
        <div className="absolute left-0 right-0 top-1/2 h-px bg-black/60 z-20" />
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={value}
            initial={{ rotateX: -90, opacity: 0 }}
            animate={{ rotateX: 0, opacity: 1 }}
            exit={{ rotateX: 90, opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
            style={{ transformStyle: 'preserve-3d', perspective: 600 }}
            className="absolute inset-0 flex items-center justify-center"
          >
            <span className="text-[clamp(56px,15vw,130px)] font-bold text-white tabular-nums leading-none select-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)]"
              style={{ fontFeatureSettings: '"tnum"' }}>
              {value}
            </span>
          </motion.div>
        </AnimatePresence>
        {/* subtle highlight on top half */}
        <div className="absolute left-0 right-0 top-0 h-1/2 bg-gradient-to-b from-white/5 to-transparent pointer-events-none z-10" />
      </div>
    </div>
  );
};

const FlipClockOverlay = ({ open, onClose, remainingMs, phaseLabel, running, onToggleRun, cyclePct }: Props) => {
  const wakeLockRef = useRef<any>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    // Wake lock
    (async () => {
      try {
        // @ts-ignore — wakeLock may not exist on all browsers
        wakeLockRef.current = await navigator.wakeLock?.request('screen');
      } catch {}
    })();
    return () => {
      window.removeEventListener('keydown', onKey);
      try { wakeLockRef.current?.release?.(); } catch {}
      wakeLockRef.current = null;
    };
  }, [open, onClose]);

  if (!open) return null;

  const total = Math.max(0, Math.floor(remainingMs / 1000));
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const showHours = hours > 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-gradient-to-b from-black via-zinc-950 to-black flex flex-col items-center justify-center overflow-hidden"
    >
      {/* Ambient glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-indigo-500/10 blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-violet-500/10 blur-[120px]" />
      </div>

      {/* Close */}
      <button
        onClick={onClose}
        aria-label="Exit full screen"
        className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 text-white/80 flex items-center justify-center backdrop-blur-md z-10"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Phase label */}
      <p className="text-xs sm:text-sm uppercase tracking-[0.3em] text-white/50 mb-6 z-10">{phaseLabel}</p>

      {/* Clock */}
      <div className="flex items-end justify-center z-10" style={{ perspective: 1000 }}>
        {showHours && (
          <>
            <FlipCard value={pad2(hours)} />
            <span className="text-[clamp(40px,10vw,80px)] text-white/40 font-bold mx-1 self-center">:</span>
          </>
        )}
        <FlipCard value={pad2(mins)} />
        <span className="text-[clamp(40px,10vw,80px)] text-white/40 font-bold mx-1 self-center animate-pulse">:</span>
        <FlipCard value={pad2(secs)} />
      </div>

      {/* Labels */}
      <div className="flex justify-center gap-[clamp(80px,20vw,160px)] mt-4 z-10">
        {showHours && <span className="text-[10px] sm:text-xs uppercase tracking-widest text-white/40">Hours</span>}
        <span className="text-[10px] sm:text-xs uppercase tracking-widest text-white/40">Minutes</span>
        <span className="text-[10px] sm:text-xs uppercase tracking-widest text-white/40">Seconds</span>
      </div>

      {/* Progress + Controls */}
      <div className="mt-10 w-full max-w-md px-6 z-10">
        <div className="h-1 bg-white/10 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-indigo-400 to-violet-400"
            initial={{ width: 0 }}
            animate={{ width: `${cyclePct}%` }}
            transition={{ duration: 0.4 }}
          />
        </div>
        <div className="mt-6 flex items-center justify-center">
          <button
            onClick={onToggleRun}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white font-medium backdrop-blur-md transition"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? 'Pause' : 'Resume'}
          </button>
        </div>
        <p className="text-center text-[10px] text-white/30 mt-6">Press Esc to exit · Screen stays on</p>
      </div>
    </motion.div>
  );
};

export default FlipClockOverlay;
