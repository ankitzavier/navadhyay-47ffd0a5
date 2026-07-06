import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Play, Pause, RotateCcw } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  remainingMs: number;
  phaseLabel: string;
  running: boolean;
  onToggleRun: () => void;
  onReset?: () => void;
  cyclePct: number;
  forceDeskClock?: boolean;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

const FlipCard = ({ value, deskClock, compact }: { value: string; deskClock: boolean; compact: boolean }) => {
  const sizeClass = deskClock
    ? compact
      ? 'w-[clamp(68px,18vw,170px)] h-[clamp(92px,42vh,210px)]'
      : 'w-[clamp(104px,30vw,290px)] h-[clamp(132px,48vh,280px)]'
    : compact
      ? 'w-[clamp(62px,17vw,120px)] h-[clamp(88px,24vw,170px)]'
      : 'w-[clamp(84px,24vw,150px)] h-[clamp(112px,32vw,210px)]';

  const digitClass = deskClock
    ? compact
      ? 'text-[clamp(56px,15vw,150px)]'
      : 'text-[clamp(78px,25vw,230px)]'
    : compact
      ? 'text-[clamp(48px,13vw,110px)]'
      : 'text-[clamp(62px,18vw,140px)]';

  return (
    <div className={`relative ${sizeClass} mx-1.5 shrink-0`} style={{ perspective: 1200 }}>
      <div className="absolute inset-0 rounded-[1.35rem] bg-zinc-950 shadow-2xl overflow-hidden border border-white/10">
        <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-zinc-800 to-zinc-900 flex items-end justify-center overflow-hidden">
          <span className={`${digitClass} translate-y-1/2 font-bold text-white tabular-nums leading-none select-none drop-shadow-[0_5px_18px_rgba(0,0,0,0.75)]`} style={{ fontFeatureSettings: '"tnum"' }}>
            {value}
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-b from-zinc-900 to-zinc-800 flex items-start justify-center overflow-hidden">
          <span className={`${digitClass} -translate-y-1/2 font-bold text-white tabular-nums leading-none select-none drop-shadow-[0_5px_18px_rgba(0,0,0,0.75)]`} style={{ fontFeatureSettings: '"tnum"' }}>
            {value}
          </span>
        </div>

        <div className="absolute left-0 right-0 top-1/2 h-px bg-black/80 z-30" />
        <div className="absolute left-3 right-3 top-1/2 h-px bg-white/5 z-30" />

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={value}
            initial={{ rotateX: -105, opacity: 0.9 }}
            animate={{ rotateX: 0, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.52, ease: [0.2, 0.8, 0.2, 1] }}
            style={{ transformStyle: 'preserve-3d', transformOrigin: 'bottom center' }}
            className="absolute inset-x-0 top-0 h-1/2 z-20 rounded-t-[1.35rem] bg-gradient-to-b from-white/18 via-zinc-700/80 to-zinc-950 shadow-[0_18px_40px_rgba(0,0,0,0.45)] flex items-end justify-center overflow-hidden"
          >
            <span className={`${digitClass} translate-y-1/2 font-bold text-white tabular-nums leading-none select-none`} style={{ fontFeatureSettings: '"tnum"' }}>
              {value}
            </span>
          </motion.div>
        </AnimatePresence>

        <div className="absolute left-0 right-0 top-0 h-1/2 bg-gradient-to-b from-white/10 to-transparent pointer-events-none z-10" />
        <div className="absolute inset-y-5 left-0 w-1 bg-black/35 rounded-r-full" />
        <div className="absolute inset-y-5 right-0 w-1 bg-black/35 rounded-l-full" />
      </div>
    </div>
  );
};

const FlipClockOverlay = ({ open, onClose, remainingMs, phaseLabel, running, onToggleRun, onReset, cyclePct, forceDeskClock = false }: Props) => {
  const wakeLockRef = useRef<any>(null);
  const [isLandscape, setIsLandscape] = useState(false);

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

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(orientation: landscape), (max-height: 520px)');
    const apply = () => setIsLandscape(mq.matches);
    apply();
    mq.addEventListener?.('change', apply);
    return () => mq.removeEventListener?.('change', apply);
  }, []);

  if (!open) return null;

  const total = Math.max(0, Math.floor(remainingMs / 1000));
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const showHours = hours > 0;
  const deskClock = forceDeskClock || isLandscape;
  const compact = showHours;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[120] bg-gradient-to-b from-black via-zinc-950 to-black flex flex-col items-center justify-center overflow-hidden"
    >
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,hsl(var(--accent)/0.16),transparent_62%)]" />

      {/* Close */}
      <button
        onClick={onClose}
        aria-label="Exit full screen"
        className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 text-white/80 flex items-center justify-center backdrop-blur-md z-10"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Phase label */}
      <p className={`${deskClock ? 'text-[11px] mb-3' : 'text-xs sm:text-sm mb-6'} uppercase tracking-[0.32em] text-white/50 z-10 text-center px-12`}>{phaseLabel}</p>

      {/* Clock */}
      <div className="flex items-end justify-center z-10 max-w-[96vw]" style={{ perspective: 1300 }}>
        {showHours && (
          <>
            <FlipCard value={pad2(hours)} deskClock={deskClock} compact={compact} />
            <span className={`${deskClock ? 'text-[clamp(48px,10vw,120px)]' : 'text-[clamp(40px,10vw,80px)]'} text-white/40 font-bold mx-1 self-center`}>:</span>
          </>
        )}
        <FlipCard value={pad2(mins)} deskClock={deskClock} compact={compact} />
        <span className={`${deskClock ? 'text-[clamp(54px,12vw,136px)]' : 'text-[clamp(40px,10vw,80px)]'} text-white/40 font-bold mx-1 self-center animate-pulse`}>:</span>
        <FlipCard value={pad2(secs)} deskClock={deskClock} compact={compact} />
      </div>

      {/* Labels */}
      <div className={`${deskClock ? 'mt-2 gap-[clamp(70px,17vw,210px)]' : 'mt-4 gap-[clamp(80px,20vw,160px)]'} flex justify-center z-10`}>
        {showHours && <span className="text-[10px] sm:text-xs uppercase tracking-widest text-white/40">Hours</span>}
        <span className="text-[10px] sm:text-xs uppercase tracking-widest text-white/40">Minutes</span>
        <span className="text-[10px] sm:text-xs uppercase tracking-widest text-white/40">Seconds</span>
      </div>

      {/* Progress + Controls */}
      <div className={`${deskClock ? 'mt-5 max-w-2xl' : 'mt-10 max-w-md'} w-full px-6 z-10`}>
        <div className="h-1 bg-white/10 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-[hsl(var(--accent))] to-[hsl(var(--primary))]"
            initial={{ width: 0 }}
            animate={{ width: `${cyclePct}%` }}
            transition={{ duration: 0.4 }}
          />
        </div>
        <div className="mt-5 flex items-center justify-center gap-3">
          <button
            onClick={onToggleRun}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white font-medium backdrop-blur-md transition"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? 'Pause' : 'Resume'}
          </button>
          {onReset && (
            <button
              onClick={onReset}
              aria-label="Reset timer"
              className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md transition"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          )}
        </div>
        <p className="text-center text-[10px] text-white/30 mt-4">Close to return · Screen stays on</p>
      </div>
    </motion.div>
  );
};

export default FlipClockOverlay;
