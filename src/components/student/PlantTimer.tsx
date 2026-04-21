import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Play, Pause, RotateCcw, Trophy } from 'lucide-react';
import { burstConfetti } from '@/lib/confetti';
import { toast } from 'sonner';

const FOCUS_MIN = 25;
const BREAK_MIN = 5;
const TOTAL_CYCLES = 4; // 4 × (25+5) = 120 min = 2 hours
const TOTAL_FOCUS_SECONDS = FOCUS_MIN * 60 * TOTAL_CYCLES; // 6000s of pure focus

const STORAGE_KEY = 'plant_timer_state_v1';
const SESSION_COUNT_KEY = 'plant_timer_sessions_v1';

type Phase = 'idle' | 'focus' | 'break' | 'done';

interface PersistedState {
  phase: Phase;
  cycle: number; // 0..TOTAL_CYCLES-1
  remainingMs: number; // remaining in current phase
  focusSecondsAccrued: number; // total completed focus seconds across cycles
  running: boolean;
  lastTick: number; // ms epoch, used to recover elapsed while away
}

const defaultState: PersistedState = {
  phase: 'idle',
  cycle: 0,
  remainingMs: FOCUS_MIN * 60 * 1000,
  focusSecondsAccrued: 0,
  running: false,
  lastTick: Date.now(),
};

const fmt = (ms: number) => {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const haptic = (pattern: number | number[]) => {
  try { navigator.vibrate?.(pattern); } catch {}
};

const stageFor = (pct: number) => {
  if (pct < 25) return 0;   // sprout
  if (pct < 50) return 1;   // small plant
  if (pct < 75) return 2;   // big plant with branches
  if (pct < 100) return 3;  // rosebud
  return 4;                  // red rose bloomed
};

const StagePlant = ({ stage }: { stage: number }) => {
  // Soil base shared by all
  const Soil = (
    <ellipse cx="100" cy="180" rx="55" ry="8" fill="hsl(25 35% 25%)" />
  );

  const variants = {
    initial: { scale: 0.6, opacity: 0, y: 10 },
    animate: { scale: 1, opacity: 1, y: 0 },
    exit: { scale: 0.6, opacity: 0, y: -10 },
  };

  const Stage = () => {
    switch (stage) {
      case 0: // 🌱 sprout
        return (
          <g>
            <path d="M100 180 L100 155" stroke="hsl(140 60% 35%)" strokeWidth="3" strokeLinecap="round" />
            <path d="M100 162 Q90 155 88 145 Q98 150 100 160" fill="hsl(140 65% 45%)" />
            <path d="M100 158 Q110 152 113 142 Q103 148 100 158" fill="hsl(140 65% 50%)" />
          </g>
        );
      case 1: // 🌿 small plant
        return (
          <g>
            <path d="M100 180 L100 130" stroke="hsl(140 55% 30%)" strokeWidth="4" strokeLinecap="round" />
            <path d="M100 155 Q80 145 72 128 Q92 138 100 152" fill="hsl(140 65% 42%)" />
            <path d="M100 150 Q120 140 128 122 Q108 132 100 148" fill="hsl(140 65% 48%)" />
            <path d="M100 138 Q86 128 80 110 Q96 122 100 136" fill="hsl(140 60% 40%)" />
            <path d="M100 132 Q114 122 120 105 Q104 118 100 130" fill="hsl(140 60% 45%)" />
          </g>
        );
      case 2: // 🌳 bigger with branches
        return (
          <g>
            <path d="M100 180 L100 90" stroke="hsl(25 45% 30%)" strokeWidth="5" strokeLinecap="round" />
            <path d="M100 140 Q75 130 65 105" stroke="hsl(25 45% 30%)" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M100 135 Q125 125 138 100" stroke="hsl(25 45% 30%)" strokeWidth="3" fill="none" strokeLinecap="round" />
            <circle cx="65" cy="100" r="18" fill="hsl(140 55% 40%)" />
            <circle cx="138" cy="95" r="20" fill="hsl(140 55% 42%)" />
            <circle cx="100" cy="80" r="24" fill="hsl(140 60% 45%)" />
            <circle cx="85" cy="92" r="14" fill="hsl(140 60% 48%)" />
            <circle cx="118" cy="88" r="14" fill="hsl(140 60% 48%)" />
          </g>
        );
      case 3: // 🌹 rosebud forming
        return (
          <g>
            <path d="M100 180 L100 80" stroke="hsl(140 50% 32%)" strokeWidth="5" strokeLinecap="round" />
            <path d="M100 140 Q78 132 70 115" stroke="hsl(140 50% 32%)" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M100 130 Q125 122 135 105" stroke="hsl(140 50% 32%)" strokeWidth="3" fill="none" strokeLinecap="round" />
            <ellipse cx="70" cy="115" rx="14" ry="7" fill="hsl(140 55% 42%)" transform="rotate(-25 70 115)" />
            <ellipse cx="135" cy="105" rx="14" ry="7" fill="hsl(140 55% 42%)" transform="rotate(25 135 105)" />
            <ellipse cx="80" cy="95" rx="12" ry="6" fill="hsl(140 60% 45%)" transform="rotate(-20 80 95)" />
            <ellipse cx="120" cy="90" rx="12" ry="6" fill="hsl(140 60% 45%)" transform="rotate(20 120 90)" />
            {/* Bud */}
            <ellipse cx="100" cy="68" rx="10" ry="14" fill="hsl(0 65% 38%)" />
            <ellipse cx="100" cy="72" rx="8" ry="10" fill="hsl(0 70% 48%)" />
            <path d="M88 78 Q100 72 112 78 Q108 88 100 86 Q92 88 88 78" fill="hsl(140 60% 42%)" />
          </g>
        );
      case 4: // 🌹 red rose bloomed
      default:
        return (
          <g>
            <path d="M100 180 L100 75" stroke="hsl(140 50% 32%)" strokeWidth="5" strokeLinecap="round" />
            <path d="M100 140 Q76 130 66 110" stroke="hsl(140 50% 32%)" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M100 130 Q126 120 138 100" stroke="hsl(140 50% 32%)" strokeWidth="3" fill="none" strokeLinecap="round" />
            <ellipse cx="66" cy="110" rx="16" ry="8" fill="hsl(140 55% 42%)" transform="rotate(-25 66 110)" />
            <ellipse cx="138" cy="100" rx="16" ry="8" fill="hsl(140 55% 42%)" transform="rotate(25 138 100)" />
            <ellipse cx="80" cy="92" rx="14" ry="7" fill="hsl(140 60% 45%)" transform="rotate(-20 80 92)" />
            <ellipse cx="120" cy="88" rx="14" ry="7" fill="hsl(140 60% 45%)" transform="rotate(20 120 88)" />
            {/* Rose bloom */}
            <g>
              <circle cx="100" cy="58" r="22" fill="hsl(0 70% 38%)" />
              <circle cx="92" cy="54" r="14" fill="hsl(0 75% 48%)" />
              <circle cx="108" cy="56" r="14" fill="hsl(0 75% 46%)" />
              <circle cx="100" cy="48" r="13" fill="hsl(0 80% 55%)" />
              <circle cx="100" cy="62" r="10" fill="hsl(0 85% 60%)" />
              <circle cx="100" cy="58" r="6" fill="hsl(0 90% 70%)" />
            </g>
            <path d="M86 80 Q100 72 114 80 Q108 92 100 90 Q92 92 86 80" fill="hsl(140 60% 42%)" />
          </g>
        );
    }
  };

  return (
    <svg viewBox="0 0 200 200" className="w-full h-full">
      {Soil}
      <AnimatePresence mode="wait">
        <motion.g
          key={stage}
          variants={variants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={{ duration: 0.5, ease: 'easeOut' }}
          style={{ transformOrigin: '100px 180px' }}
        >
          <Stage />
        </motion.g>
      </AnimatePresence>
    </svg>
  );
};

const PlantTimer = () => {
  const [state, setState] = useState<PersistedState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState;
      const parsed = JSON.parse(raw) as PersistedState;
      // If was running, account for time elapsed while away
      if (parsed.running && parsed.phase !== 'idle' && parsed.phase !== 'done') {
        const elapsed = Date.now() - parsed.lastTick;
        let remaining = parsed.remainingMs - elapsed;
        let phase = parsed.phase as Phase;
        let cycle = parsed.cycle;
        let focusAccrued = parsed.focusSecondsAccrued;
        // Catch-up loop in case user was away for many phases
        while (remaining <= 0 && (phase as Phase) !== 'done') {
          if (phase === 'focus') {
            focusAccrued += FOCUS_MIN * 60;
            if (cycle + 1 >= TOTAL_CYCLES) {
              phase = 'done';
              remaining = 0;
              break;
            }
            phase = 'break';
            remaining += BREAK_MIN * 60 * 1000;
          } else if (phase === 'break') {
            cycle += 1;
            phase = 'focus';
            remaining += FOCUS_MIN * 60 * 1000;
          }
        }
        return { ...parsed, phase, cycle, remainingMs: Math.max(0, remaining), focusSecondsAccrued: focusAccrued, lastTick: Date.now() };
      }
      return parsed;
    } catch {
      return defaultState;
    }
  });
  const [sessionCount, setSessionCount] = useState<number>(() => {
    try { return Number(localStorage.getItem(SESSION_COUNT_KEY) || 0); } catch { return 0; }
  });
  const [celebrate, setCelebrate] = useState(false);
  const tickRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  // Persist state
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }, [state]);

  // Tick loop
  useEffect(() => {
    if (!state.running || state.phase === 'idle' || state.phase === 'done') return;
    tickRef.current = window.setInterval(() => {
      setState(prev => {
        if (!prev.running) return prev;
        const now = Date.now();
        const elapsed = now - prev.lastTick;
        let remaining = prev.remainingMs - elapsed;
        let phase: Phase = prev.phase;
        let cycle = prev.cycle;
        let focusAccrued = prev.focusSecondsAccrued;

        if (remaining <= 0) {
          if (phase === 'focus') {
            focusAccrued += FOCUS_MIN * 60;
            haptic([100, 60, 100]);
            if (cycle + 1 >= TOTAL_CYCLES) {
              return { ...prev, phase: 'done', remainingMs: 0, focusSecondsAccrued: focusAccrued, running: false, lastTick: now };
            }
            phase = 'break';
            remaining = BREAK_MIN * 60 * 1000;
            toast.success(`Cycle ${cycle + 1}/${TOTAL_CYCLES} done — 5 min break 🌿`);
          } else if (phase === 'break') {
            cycle += 1;
            phase = 'focus';
            remaining = FOCUS_MIN * 60 * 1000;
            toast.info(`Back to focus — cycle ${cycle + 1}/${TOTAL_CYCLES} 🎯`);
          }
        }
        return { ...prev, phase, cycle, remainingMs: remaining, focusSecondsAccrued: focusAccrued, lastTick: now };
      });
    }, 1000);
    return () => { if (tickRef.current) window.clearInterval(tickRef.current); };
  }, [state.running, state.phase]);

  // Celebrate when done
  useEffect(() => {
    if (state.phase === 'done' && !finishedRef.current) {
      finishedRef.current = true;
      const next = sessionCount + 1;
      setSessionCount(next);
      try { localStorage.setItem(SESSION_COUNT_KEY, String(next)); } catch {}
      setCelebrate(true);
      burstConfetti();
      haptic([200, 100, 200, 100, 300]);
      toast.success('🌹 2-hour focus session complete! Achievement unlocked!', { duration: 5000 });
      setTimeout(() => setCelebrate(false), 4000);
    }
    if (state.phase !== 'done') finishedRef.current = false;
  }, [state.phase, sessionCount]);

  const start = () => {
    if (state.phase === 'idle') {
      setState({ ...defaultState, phase: 'focus', running: true, lastTick: Date.now() });
    } else if (state.phase === 'done') {
      setState({ ...defaultState, phase: 'focus', running: true, lastTick: Date.now() });
    } else {
      setState(prev => ({ ...prev, running: true, lastTick: Date.now() }));
    }
    haptic(30);
  };
  const pause = () => {
    setState(prev => {
      if (!prev.running) return prev;
      const elapsed = Date.now() - prev.lastTick;
      return { ...prev, running: false, remainingMs: Math.max(0, prev.remainingMs - elapsed), lastTick: Date.now() };
    });
    haptic(30);
  };
  const reset = () => {
    setState(defaultState);
    finishedRef.current = false;
    haptic(50);
  };

  // Progress: based on focus time accrued + current focus phase progress
  const currentFocusElapsed = state.phase === 'focus'
    ? (FOCUS_MIN * 60 * 1000 - state.remainingMs) / 1000
    : 0;
  const totalFocusSeconds = state.focusSecondsAccrued + Math.max(0, currentFocusElapsed);
  const overallPct = Math.min(100, (totalFocusSeconds / TOTAL_FOCUS_SECONDS) * 100);
  const stage = stageFor(overallPct);

  const phaseLabel =
    state.phase === 'idle' ? 'Ready to grow 🌱' :
    state.phase === 'focus' ? `Focus · cycle ${state.cycle + 1}/${TOTAL_CYCLES}` :
    state.phase === 'break' ? 'Short break 🌿' :
    'Session complete 🌹';

  const milestones = [5, 10, 25, 50];
  const nextMilestone = milestones.find(m => sessionCount < m);

  return (
    <Card className="border-0 shadow-sm overflow-hidden">
      <CardContent className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground">2-Hour Focus Garden 🌹</p>
            <p className="text-[11px] text-muted-foreground">{phaseLabel}</p>
          </div>
          <Badge variant="secondary" className="text-[10px] gap-1">
            <Trophy className="w-3 h-3" /> {sessionCount} {sessionCount === 1 ? 'session' : 'sessions'}
          </Badge>
        </div>

        {/* Plant stage */}
        <motion.div
          className="relative mx-auto w-48 h-48 rounded-2xl bg-gradient-to-b from-sky-100 to-amber-50 dark:from-slate-800 dark:to-slate-900"
          animate={celebrate ? { scale: [1, 1.05, 1] } : {}}
          transition={{ duration: 0.6, repeat: celebrate ? 2 : 0 }}
        >
          <StagePlant stage={stage} />
          {state.phase === 'done' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute inset-x-0 -bottom-2 text-center"
            >
              <Badge className="bg-gradient-to-r from-rose-500 to-red-600 text-white border-0 shadow-md">
                🏆 2-hour achievement!
              </Badge>
            </motion.div>
          )}
        </motion.div>

        {/* Timer + progress */}
        <div className="text-center space-y-2">
          <p className="text-4xl font-bold tabular-nums text-foreground">{fmt(state.remainingMs)}</p>
          <Progress value={overallPct} className="h-2" />
          <p className="text-[10px] text-muted-foreground">
            {Math.floor(totalFocusSeconds / 60)} / 120 min focused
            {nextMilestone && ` · next badge at ${nextMilestone} sessions`}
          </p>
        </div>

        {/* Controls */}
        <div className="flex gap-2">
          {!state.running ? (
            <Button onClick={start} className="flex-1 gap-2">
              <Play className="w-4 h-4" />
              {state.phase === 'idle' || state.phase === 'done' ? 'Start 2-hour session' : 'Resume'}
            </Button>
          ) : (
            <Button onClick={pause} variant="secondary" className="flex-1 gap-2">
              <Pause className="w-4 h-4" /> Pause
            </Button>
          )}
          <Button onClick={reset} variant="outline" size="icon" aria-label="Reset">
            <RotateCcw className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default PlantTimer;
