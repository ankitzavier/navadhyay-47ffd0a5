import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { ArrowLeft, Wifi, WifiOff, Play, Pause, RotateCcw, RotateCw, Coffee, BookOpen, Settings2, Trophy, ChevronRight, Flame } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useAuth } from '@/contexts/AuthContext';
import { flushPending, queueSessionIncrement, queueTimerCfg, flushTimerCfg, queueLog } from '@/lib/offlineStudy';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { burstConfetti } from '@/lib/confetti';
import FlipClockOverlay from '@/components/student/FlipClockOverlay';
import BreakOverlay from '@/components/student/BreakOverlay';


type Mode = 'study' | 'work';
type Phase = 'idle' | 'focus' | 'break' | 'done';

interface Config { focus: number; break: number; cycles: number; }
const defaultsFor = (mode: Mode): Config =>
  mode === 'study' ? { focus: 25, break: 5, cycles: 4 } : { focus: 50, break: 10, cycles: 3 };

const CONFIG_KEY = (m: Mode) => `focus_timer_cfg_${m}`;
const STATE_KEY = 'focus_timer_state_v2';

interface Persisted {
  mode: Mode;
  phase: Phase;
  cycle: number;
  remainingMs: number;
  focusSecondsAccrued: number;
  running: boolean;
  lastTick: number;
  cfg: Config;
}

const fmt = (ms: number) => {
  const t = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};
const haptic = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch {} };

/* ---------- Plant SVG (study mode) ---------- */
const PlantSVG = ({ pct }: { pct: number }) => {
  const stage = pct < 25 ? 0 : pct < 50 ? 1 : pct < 75 ? 2 : pct < 100 ? 3 : 4;
  return (
    <svg viewBox="0 0 200 200" className="w-full h-full">
      <ellipse cx="100" cy="180" rx="55" ry="8" fill="hsl(25 35% 25%)" />
      <AnimatePresence mode="wait">
        <motion.g key={stage}
          initial={{ scale: 0.7, opacity: 0, y: 12 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.7, opacity: 0, y: -8 }}
          transition={{ duration: 0.5 }}
          style={{ transformOrigin: '100px 180px' }}
        >
          {stage === 0 && (
            <g>
              <path d="M100 180 L100 160" stroke="hsl(140 60% 35%)" strokeWidth="3" strokeLinecap="round" />
              <path d="M100 162 Q90 155 88 145 Q98 150 100 160" fill="hsl(140 65% 45%)" />
            </g>
          )}
          {stage === 1 && (
            <g>
              <path d="M100 180 L100 130" stroke="hsl(140 55% 30%)" strokeWidth="4" strokeLinecap="round" />
              <path d="M100 150 Q80 140 72 124 Q92 134 100 148" fill="hsl(140 65% 42%)" />
              <path d="M100 145 Q120 135 128 118 Q108 128 100 144" fill="hsl(140 65% 48%)" />
            </g>
          )}
          {stage === 2 && (
            <g>
              <path d="M100 180 L100 95" stroke="hsl(25 45% 30%)" strokeWidth="5" strokeLinecap="round" />
              <circle cx="70" cy="105" r="18" fill="hsl(140 55% 40%)" />
              <circle cx="132" cy="100" r="20" fill="hsl(140 55% 42%)" />
              <circle cx="100" cy="85" r="24" fill="hsl(140 60% 45%)" />
            </g>
          )}
          {stage === 3 && (
            <g>
              <path d="M100 180 L100 80" stroke="hsl(140 50% 32%)" strokeWidth="5" strokeLinecap="round" />
              <ellipse cx="72" cy="110" rx="14" ry="7" fill="hsl(140 55% 42%)" transform="rotate(-25 72 110)" />
              <ellipse cx="130" cy="100" rx="14" ry="7" fill="hsl(140 55% 42%)" transform="rotate(25 130 100)" />
              <ellipse cx="100" cy="72" rx="10" ry="14" fill="hsl(0 65% 38%)" />
              <ellipse cx="100" cy="76" rx="8" ry="10" fill="hsl(0 70% 48%)" />
            </g>
          )}
          {stage === 4 && (
            <g>
              <path d="M100 180 L100 75" stroke="hsl(140 50% 32%)" strokeWidth="5" strokeLinecap="round" />
              <ellipse cx="68" cy="108" rx="16" ry="8" fill="hsl(140 55% 42%)" transform="rotate(-25 68 108)" />
              <ellipse cx="134" cy="98" rx="16" ry="8" fill="hsl(140 55% 42%)" transform="rotate(25 134 98)" />
              <circle cx="100" cy="58" r="22" fill="hsl(0 70% 38%)" />
              <circle cx="92" cy="54" r="14" fill="hsl(0 75% 48%)" />
              <circle cx="108" cy="56" r="14" fill="hsl(0 75% 46%)" />
              <circle cx="100" cy="48" r="13" fill="hsl(0 80% 55%)" />
            </g>
          )}
        </motion.g>
      </AnimatePresence>
    </svg>
  );
};

/* ---------- Coffee SVG (work mode) ---------- */
const CoffeeSVG = ({ pct, running }: { pct: number; running: boolean }) => {
  // Liquid fill height inside cup (cup interior: y from 100 to 150)
  const fillY = 150 - (50 * Math.min(1, pct / 100));
  return (
    <svg viewBox="0 0 200 200" className="w-full h-full">
      {/* Steam */}
      {running && (
        <g>
          {[0, 1, 2].map((i) => (
            <motion.path
              key={i}
              d={`M${85 + i * 15} 80 Q${80 + i * 15} 60 ${90 + i * 15} 40 Q${100 + i * 15} 20 ${88 + i * 15} 0`}
              stroke="hsl(var(--muted-foreground))"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
              opacity={0.5}
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: [0, 0.6, 0] }}
              transition={{ duration: 2.5, repeat: Infinity, delay: i * 0.5, ease: 'easeOut' }}
            />
          ))}
        </g>
      )}
      {/* Saucer */}
      <ellipse cx="100" cy="175" rx="70" ry="6" fill="hsl(30 20% 60%)" opacity="0.4" />
      <ellipse cx="100" cy="170" rx="65" ry="8" fill="hsl(30 20% 75%)" />
      {/* Cup body */}
      <path d="M55 100 L60 160 Q60 170 75 170 L125 170 Q140 170 140 160 L145 100 Z"
        fill="hsl(0 0% 98%)" stroke="hsl(25 25% 40%)" strokeWidth="2" />
      {/* Cup rim */}
      <ellipse cx="100" cy="100" rx="45" ry="8" fill="hsl(0 0% 100%)" stroke="hsl(25 25% 40%)" strokeWidth="2" />
      {/* Liquid clip */}
      <defs>
        <clipPath id="cupInside">
          <path d="M58 100 L63 160 Q63 168 76 168 L124 168 Q137 168 137 160 L142 100 Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#cupInside)">
        <motion.rect
          x="55" y={fillY} width="90" height="80"
          fill="hsl(25 60% 30%)"
          animate={{ y: fillY }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
        {/* Foam */}
        <motion.ellipse cx="100" cy={fillY + 2} rx="42" ry="3" fill="hsl(30 35% 88%)"
          animate={{ cy: fillY + 2 }} transition={{ duration: 0.8 }} />
      </g>
      {/* Handle */}
      <path d="M140 115 Q165 120 165 140 Q165 158 140 155" fill="none" stroke="hsl(25 25% 40%)" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
};

/* ---------- Rose Tree (one per completed focus hour) ---------- */
const RoseTree = ({ index }: { index: number }) => (
  <motion.svg
    initial={{ scale: 0, y: 10, opacity: 0 }}
    animate={{ scale: 1, y: 0, opacity: 1 }}
    transition={{ type: 'spring', stiffness: 220, damping: 16, delay: index * 0.05 }}
    viewBox="0 0 40 56" className="w-9 h-12 shrink-0"
  >
    {/* trunk */}
    <path d="M20 56 L20 38" stroke="hsl(25 45% 30%)" strokeWidth="3" strokeLinecap="round" />
    {/* foliage */}
    <circle cx="13" cy="30" r="9" fill="hsl(140 55% 40%)" />
    <circle cx="27" cy="28" r="10" fill="hsl(140 55% 44%)" />
    <circle cx="20" cy="22" r="11" fill="hsl(140 60% 46%)" />
    {/* roses */}
    <circle cx="14" cy="26" r="2.4" fill="hsl(0 75% 52%)" />
    <circle cx="26" cy="24" r="2.4" fill="hsl(340 75% 55%)" />
    <circle cx="20" cy="18" r="2.6" fill="hsl(0 80% 58%)" />
  </motion.svg>
);

const Garden = ({ hours }: { hours: number }) => {
  const trees = Math.max(0, Math.floor(hours));
  // Show up to 12 trees (2 rows of 6); cap visual but show counter beyond
  const shown = Math.min(trees, 12);
  const rows = [shown > 6 ? Array.from({ length: 6 }) : Array.from({ length: shown }),
                shown > 6 ? Array.from({ length: shown - 6 }) : []];
  return (
    <div className="mt-3 rounded-2xl bg-gradient-to-b from-emerald-500/5 to-emerald-700/15 border border-emerald-500/15 overflow-hidden">
      <div className="px-3 pt-3 pb-1 flex items-center justify-between">
        <p className="text-xs font-semibold text-foreground">🌳 Your Garden</p>
        <span className="text-[11px] text-muted-foreground">{trees} {trees === 1 ? 'rose tree' : 'rose trees'} · {trees > 0 ? `🔥 +${trees} streak` : 'Start growing'}</span>
      </div>
      <div className="px-3 pb-2">
        {rows.map((row, ri) => (
          <div key={ri} className="flex items-end justify-around min-h-[52px] border-b border-dashed border-emerald-500/20 last:border-b-0">
            {row.length === 0 && ri === 0 ? (
              <p className="text-[11px] text-muted-foreground py-4">Finish 1 hour of focus to plant your first rose tree 🌹</p>
            ) : row.map((_, i) => <RoseTree key={`${ri}-${i}`} index={ri * 6 + i} />)}
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------- Settings input that commits onBlur/Enter (no live reset to 1) ---------- */
const CfgNumberInput = ({ label, value, min, max, disabled, onCommit }: {
  label: string; value: number; min: number; max: number; disabled?: boolean; onCommit: (v: number) => void;
}) => {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => { setDraft(String(value)); }, [value]);
  const commit = () => {
    const n = parseInt(draft, 10);
    const v = Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : value;
    setDraft(String(v));
    if (v !== value) onCommit(v);
  };
  return (
    <div>
      <label className="text-xs font-medium block mb-1">{label}</label>
      <input
        type="number" inputMode="numeric" min={min} max={max} value={draft} disabled={disabled}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') { (e.target as HTMLInputElement).blur(); } }}
        className="w-full h-10 rounded-md border border-input bg-background px-2 text-sm tabular-nums focus:outline-hidden focus:ring-2 focus:ring-ring disabled:opacity-50"
      />
    </div>
  );
};



const StudyTimer = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [showFlip, setShowFlip] = useState(false);
  const [landscapeRequested, setLandscapeRequested] = useState(false);

  // Auto-open full-screen flip clock in landscape (mobile/tablet)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(orientation: landscape) and (max-height: 500px)');
    const apply = () => { if (mq.matches) { setLandscapeRequested(true); setShowFlip(true); } };
    apply();
    const handler = (e: MediaQueryListEvent) => {
      setLandscapeRequested(e.matches);
      setShowFlip(e.matches ? true : false);
    };
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  // Load persisted state OR init
  const [state, setState] = useState<Persisted>(() => {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (raw) {
        const p = JSON.parse(raw) as Persisted;
        if (p.running && p.phase !== 'idle' && p.phase !== 'done') {
          const elapsed = Date.now() - p.lastTick;
          let remaining = p.remainingMs - elapsed;
          let phase: Phase = p.phase;
          let cycle = p.cycle;
          let focusSecondsAccrued = p.focusSecondsAccrued;
          while (remaining <= 0 && (phase as Phase) !== 'done') {
            if (phase === 'focus') {
              focusSecondsAccrued += p.cfg.focus * 60;
              if (cycle + 1 >= p.cfg.cycles) { phase = 'done' as Phase; remaining = 0; break; }
              phase = 'break' as Phase; remaining += p.cfg.break * 60 * 1000;
            } else if (phase === 'break') {
              cycle += 1; phase = 'focus' as Phase; remaining += p.cfg.focus * 60 * 1000;
            }
          }
          return { ...p, phase, cycle, focusSecondsAccrued, remainingMs: Math.max(0, remaining), lastTick: Date.now() };
        }
        return p;
      }
    } catch {}
    const cfg = defaultsFor('study');
    return { mode: 'study', phase: 'idle', cycle: 0, remainingMs: cfg.focus * 60 * 1000, focusSecondsAccrued: 0, running: false, lastTick: Date.now(), cfg };
  });

  // Persist
  useEffect(() => { try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch {} }, [state]);


  // ── Cloud sync: timer settings (cross-device) ──
  const hydratedRef = useRef(false);
  useEffect(() => {
    if (!user || hydratedRef.current) return;
    hydratedRef.current = true;
    (async () => {
      try {
        const { data } = await supabase
          .from('user_timer_settings')
          .select('mode, focus_minutes, break_minutes, cycles')
          .eq('user_id', user.id);
        if (data && data.length) {
          data.forEach((row: any) => {
            const cfg = { focus: row.focus_minutes, break: row.break_minutes, cycles: row.cycles };
            try { localStorage.setItem(CONFIG_KEY(row.mode as Mode), JSON.stringify(cfg)); } catch {}
          });
          // Re-hydrate current mode if not running
          setState((prev) => {
            if (prev.running) return prev;
            const match = data.find((r: any) => r.mode === prev.mode);
            if (!match) return prev;
            const cfg = { focus: match.focus_minutes, break: match.break_minutes, cycles: match.cycles };
            return { ...prev, cfg, phase: 'idle', cycle: 0, focusSecondsAccrued: 0, remainingMs: cfg.focus * 60 * 1000, lastTick: Date.now() };
          });
        }
      } catch {}
      // Flush anything queued offline previously
      try { await flushTimerCfg(user.id); } catch {}
    })();
  }, [user]);

  // ── Mini-dashboard data (today minutes + streak + leaderboard toggle) ──
  const [todayMin, setTodayMin] = useState(0);
  const [streak, setStreak] = useState(0);
  const [showOnLb, setShowOnLb] = useState(true);
  const [weekFocused, setWeekFocused] = useState<number[]>([0, 0, 0, 0, 0, 0, 0]);
  useEffect(() => {
    if (!user) return;
    (async () => {
      const today = new Date().toISOString().split('T')[0];
      const since = new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0];
      const [{ data: logs }, { data: prof }] = await Promise.all([
        supabase.from('study_logs').select('date, hours').eq('user_id', user.id).gte('date', since).order('date', { ascending: false }),
        supabase.from('profiles').select('display_name, show_on_leaderboard').eq('user_id', user.id).maybeSingle(),
      ]);
      const tHrs = Number((logs || []).find((l: any) => l.date === today)?.hours || 0);
      setTodayMin(Math.round(tHrs * 60));
      let s = 0;
      const map = new Map<string, number>();
      (logs || []).forEach((l: any) => map.set(l.date, Number(l.hours)));
      for (let i = 0; i < 365; i++) {
        const d = new Date(Date.now() - i * 86400000).toISOString().split('T')[0];
        if ((map.get(d) || 0) > 0) s++; else break;
      }
      setStreak(s);
      // Last 7 days (oldest → today) focused minutes
      const wk: number[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86400000).toISOString().split('T')[0];
        wk.push(Math.round((map.get(d) || 0) * 60));
      }
      setWeekFocused(wk);
      if (prof) setShowOnLb((prof as any).show_on_leaderboard !== false);
    })();
  }, [user, state.phase === 'done']);

  const firstName = useMemo(() => {
    const n = (user?.user_metadata as any)?.full_name || (user?.user_metadata as any)?.name || user?.email?.split('@')[0] || 'friend';
    return String(n).split(' ')[0];
  }, [user]);

  // Rotating motivational shayari
  const SHAYARI = useMemo(() => [
    'Mehnat itni khamoshi se karo, kismat shor macha de 📚',
    'Aaj ka pasina kal ki muskaan hai ✨',
    'Sapne dekho, fir unhe sach karne nikal pado 🚀',
    'Thoda aur — bas thoda aur, manzil door nahi 🌟',
    'Padhne wale jeetate hain, sone wale dekhte rah jaate hain 💪',
    'Har page jo aaj padha, kal ki taqdeer likhega 📖',
    'Focus aaj, freedom kal 🔥',
    'Tu ruk mat, raasta khud banta jaayega 🛤️',
    'Chhoti shuruaat, badi udaan 🦅',
    'Books are silent teachers — listen carefully 🤫',
    'Discipline beats motivation every single day ⚡',
    'Tujhe khud pe bharosa rakhna seekhna hoga 💯',
  ], []);
  const [shayariIdx, setShayariIdx] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setShayariIdx((i) => (i + 1) % SHAYARI.length), 8000);
    return () => clearInterval(id);
  }, [SHAYARI.length]);

  const toggleLeaderboard = async (v: boolean) => {
    setShowOnLb(v);
    if (!user) return;
    try { await supabase.from('profiles').update({ show_on_leaderboard: v } as any).eq('user_id', user.id); } catch {}
  };



  // Online/offline + flush
  useEffect(() => {
    const onOnline = async () => {
      setOnline(true);
      if (!user) return;
      await flushPending(user.id);
      queryClient.invalidateQueries({ queryKey: ['study-logs'] });
      queryClient.invalidateQueries({ queryKey: ['profile', user.id] });
    };
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [user, queryClient]);

  const openLandscapeClock = async () => {
    setLandscapeRequested(true);
    setShowFlip(true);
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
      await (screen.orientation as any)?.lock?.('landscape');
    } catch {}
  };

  const closeLandscapeClock = async () => {
    setShowFlip(false);
    setLandscapeRequested(false);
    try { (screen.orientation as any)?.unlock?.(); } catch {}
    try { if (document.fullscreenElement) await document.exitFullscreen?.(); } catch {}
  };

  // Tick
  const tickRef = useRef<number | null>(null);
  useEffect(() => {
    if (!state.running || state.phase === 'idle' || state.phase === 'done') return;
    tickRef.current = window.setInterval(() => {
      setState((prev) => {
        if (!prev.running) return prev;
        const now = Date.now();
        const elapsed = now - prev.lastTick;
        let remaining = prev.remainingMs - elapsed;
        let { phase, cycle, focusSecondsAccrued } = prev;
        while (remaining <= 0 && phase !== 'done') {
          if (phase === 'focus') {
            focusSecondsAccrued += prev.cfg.focus * 60;
            haptic([120, 60, 120]);
            if (cycle + 1 >= prev.cfg.cycles) {
              return { ...prev, phase: 'done', remainingMs: 0, focusSecondsAccrued, running: false, lastTick: now };
            }
            phase = 'break'; remaining += prev.cfg.break * 60 * 1000;
            toast.success(`Cycle ${cycle + 1}/${prev.cfg.cycles} done · ${prev.cfg.break} min break ${prev.mode === 'study' ? '🌿' : '☕'}`);
          } else if (phase === 'break') {
            cycle += 1; phase = 'focus'; remaining += prev.cfg.focus * 60 * 1000;
            toast.info(`Back to focus · cycle ${cycle + 1}/${prev.cfg.cycles}`);
          }
        }
        return { ...prev, phase, cycle, remainingMs: remaining, focusSecondsAccrued, lastTick: now };
      });
    }, 1000);
    return () => { if (tickRef.current) window.clearInterval(tickRef.current); };
  }, [state.running, state.phase]);

  // Completion → log to DB (guarded so reload/offline never double-counts or loses hours)
  const LOGGED_KEY = 'focus_timer_logged_ids_v1';
  const isAlreadyLogged = (id: string): boolean => {
    try {
      const raw = localStorage.getItem(LOGGED_KEY);
      const ids: string[] = raw ? JSON.parse(raw) : [];
      return ids.includes(id);
    } catch { return false; }
  };
  const markLogged = (id: string) => {
    try {
      const raw = localStorage.getItem(LOGGED_KEY);
      const ids: string[] = raw ? JSON.parse(raw) : [];
      if (!ids.includes(id)) ids.push(id);
      // Keep last 50 ids
      localStorage.setItem(LOGGED_KEY, JSON.stringify(ids.slice(-50)));
    } catch {}
  };
  useEffect(() => {
    if (state.phase !== 'done') return;
    // Unique id per completed session — survives reloads, prevents re-logging
    const completionId = `${state.mode}_${state.lastTick}_${state.focusSecondsAccrued}`;
    if (isAlreadyLogged(completionId)) return;
    markLogged(completionId);
    burstConfetti();
    haptic([200, 100, 200, 100, 300]);
    toast.success(`🎉 Session complete! ${state.cfg.focus * state.cfg.cycles} min focused`, { duration: 5000 });
    if (!user) return;
    const today = new Date().toISOString().split('T')[0];
    const hrs = Number((state.focusSecondsAccrued / 3600).toFixed(4));
    const subjectName = state.mode === 'study' ? 'Focus Timer' : 'Work Session';
    const queueEverything = () => {
      queueLog({ date: today, hours: hrs, subject: subjectName, additive: true });
      queueSessionIncrement();
    };
    if (!navigator.onLine) { queueEverything(); return; }
    (async () => {
      try {
        const { data: existing, error: selErr } = await supabase.from('study_logs').select('id, hours')
          .eq('user_id', user.id).eq('date', today).maybeSingle();
        if (selErr) throw selErr;
        if (existing) {
          const { error } = await supabase.from('study_logs')
            .update({ hours: Number(existing.hours) + hrs }).eq('id', existing.id);
          if (error) throw error;
        } else {
          const { error } = await supabase.from('study_logs')
            .insert({ user_id: user.id, date: today, hours: hrs, subject: subjectName } as any);
          if (error) throw error;
        }
        const { data: prof } = await supabase.from('profiles').select('study_sessions').eq('user_id', user.id).maybeSingle();
        const { error: pErr } = await supabase.from('profiles')
          .update({ study_sessions: ((prof as any)?.study_sessions || 0) + 1 } as any).eq('user_id', user.id);
        if (pErr) throw pErr;
        queryClient.invalidateQueries({ queryKey: ['study-logs'] });
        queryClient.invalidateQueries({ queryKey: ['ranking'] });
      } catch {
        // Network or DB error — fall back to offline queue so nothing is lost
        queueEverything();
        toast.info('Saved locally — will sync when back online');
      }
    })();
  }, [state.phase, state.lastTick, state.focusSecondsAccrued, state.cfg, state.mode, user, queryClient]);

  const switchMode = (m: Mode) => {
    if (state.running) { toast.error('Pause the timer first to switch modes'); return; }
    let cfg = defaultsFor(m);
    try {
      const raw = localStorage.getItem(CONFIG_KEY(m));
      if (raw) cfg = JSON.parse(raw);
    } catch {}
    setState({ mode: m, phase: 'idle', cycle: 0, remainingMs: cfg.focus * 60 * 1000, focusSecondsAccrued: 0, running: false, lastTick: Date.now(), cfg });
  };

  const updateCfg = (next: Partial<Config>) => {
    const cfg = { ...state.cfg, ...next };
    try { localStorage.setItem(CONFIG_KEY(state.mode), JSON.stringify(cfg)); } catch {}
    setState({ ...state, cfg, phase: 'idle', cycle: 0, remainingMs: cfg.focus * 60 * 1000, focusSecondsAccrued: 0, running: false, lastTick: Date.now() });
    // Cloud sync (offline-safe: queue on failure)
    if (user) {
      if (!navigator.onLine) {
        queueTimerCfg({ mode: state.mode, focus_minutes: cfg.focus, break_minutes: cfg.break, cycles: cfg.cycles });
      } else {
        supabase.from('user_timer_settings').upsert({
          user_id: user.id, mode: state.mode,
          focus_minutes: cfg.focus, break_minutes: cfg.break, cycles: cfg.cycles,
          updated_at: new Date().toISOString(),
        } as any, { onConflict: 'user_id,mode' }).then(({ error }) => {
          if (error) queueTimerCfg({ mode: state.mode, focus_minutes: cfg.focus, break_minutes: cfg.break, cycles: cfg.cycles });
        });
      }
    }
  };


  const start = () => {
    if (state.phase === 'idle' || state.phase === 'done') {
      setState({ ...state, phase: 'focus', cycle: 0, focusSecondsAccrued: 0, remainingMs: state.cfg.focus * 60 * 1000, running: true, lastTick: Date.now() });
    } else {
      setState({ ...state, running: true, lastTick: Date.now() });
    }
    haptic(30);
  };
  const pause = () => {
    setState((prev) => {
      if (!prev.running) return prev;
      const elapsed = Date.now() - prev.lastTick;
      return { ...prev, running: false, remainingMs: Math.max(0, prev.remainingMs - elapsed), lastTick: Date.now() };
    });
    haptic(30);
  };
  const reset = () => {
    setState({ ...state, phase: 'idle', cycle: 0, focusSecondsAccrued: 0, remainingMs: state.cfg.focus * 60 * 1000, running: false, lastTick: Date.now() });
    haptic(50);
  };

  const totalFocusMs = state.cfg.focus * state.cfg.cycles * 60 * 1000;
  const currentFocusElapsed = state.phase === 'focus' ? (state.cfg.focus * 60 * 1000 - state.remainingMs) : 0;
  const totalFocusedMs = state.focusSecondsAccrued * 1000 + Math.max(0, currentFocusElapsed);
  const overallPct = Math.min(100, (totalFocusedMs / totalFocusMs) * 100);

  const phaseLabel =
    state.phase === 'idle' ? `Ready · ${state.mode === 'study' ? '🌱 grow your plant' : '☕ brew your focus'}` :
    state.phase === 'focus' ? `Focus · cycle ${state.cycle + 1}/${state.cfg.cycles}` :
    state.phase === 'break' ? `Break · ${state.cfg.break} min · cycle ${state.cycle + 1}/${state.cfg.cycles}` :
    'Session complete 🎉';

  const accent = state.mode === 'study' ? 'from-emerald-500/15 to-sky-500/10' : 'from-amber-500/15 to-orange-500/10';

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30 pb-10">
      <div className="sticky top-0 z-10 bg-background/85 backdrop-blur-lg border-b border-border px-4 py-3">
        <div className="flex items-center gap-3 max-w-2xl mx-auto">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-lg font-bold text-foreground">Focus Timer</h1>
            <p className="text-xs text-muted-foreground">{phaseLabel}</p>
          </div>
          <span className={`inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded-full ${online ? 'bg-emerald-500/10 text-emerald-600' : 'bg-amber-500/10 text-amber-600'}`}>
            {online ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            {online ? 'Online' : 'Offline'}
          </span>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Settings"><Settings2 className="w-5 h-5" /></Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-3xl">
              <SheetHeader><SheetTitle>Customize timer</SheetTitle></SheetHeader>
              <div className="space-y-5 py-4 max-h-[70vh] overflow-y-auto">
                {/* Quick presets */}
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2">Quick presets</p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { f: 25, b: 5, c: 4, label: '25 / 5' },
                      { f: 45, b: 15, c: 3, label: '45 / 15' },
                      { f: 90, b: 20, c: 2, label: '90 / 20' },
                      { f: 120, b: 30, c: 1, label: '120 / 30' },
                    ].map((p) => {
                      const active = state.cfg.focus === p.f && state.cfg.break === p.b && state.cfg.cycles === p.c;
                      return (
                        <button key={p.label} disabled={state.running} onClick={() => updateCfg({ focus: p.f, break: p.b, cycles: p.c })}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${active ? 'bg-accent text-accent-foreground border-accent' : 'bg-muted border-transparent text-muted-foreground hover:bg-muted/70'} disabled:opacity-50`}>
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom numeric inputs — commit on blur/Enter so typing doesn't reset to 1 */}
                <div className="grid grid-cols-3 gap-3">
                  <CfgNumberInput label="Focus (min)" min={1} max={180} value={state.cfg.focus} disabled={state.running}
                    onCommit={(v) => updateCfg({ focus: v })} />
                  <CfgNumberInput label="Break (min)" min={0} max={60} value={state.cfg.break} disabled={state.running}
                    onCommit={(v) => updateCfg({ break: v })} />
                  <CfgNumberInput label="Cycles" min={1} max={10} value={state.cfg.cycles} disabled={state.running}
                    onCommit={(v) => updateCfg({ cycles: v })} />
                </div>

                <p className="text-[11px] text-muted-foreground">Total focus time: <strong>{state.cfg.focus * state.cfg.cycles} minutes</strong> across {state.cfg.cycles} {state.cfg.cycles === 1 ? 'cycle' : 'cycles'}.</p>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-5 space-y-5">
        {/* Mode toggle */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-muted">
          <button
            onClick={() => switchMode('study')}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              state.mode === 'study' ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground'
            }`}
          >
            <BookOpen className="w-4 h-4" /> Study
          </button>
          <button
            onClick={() => switchMode('work')}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              state.mode === 'work' ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground'
            }`}
          >
            <Coffee className="w-4 h-4" /> Work
          </button>
        </div>

        {/* Mini dashboard: greeting + today + streak + rotating shayari */}
        <Card className="border-0 shadow-xs bg-gradient-to-br from-primary/10 to-accent/5">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-foreground">Hey {firstName} 👋</p>
                <p className="text-[11px] text-muted-foreground">Aaj ka focus: <strong className="text-foreground">{todayMin} min</strong></p>
              </div>
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-500/10 text-orange-600 text-xs font-semibold">
                <Flame className="w-3.5 h-3.5" /> {streak}d streak
              </div>
            </div>
            <div className="relative h-9 overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.p
                  key={shayariIdx}
                  initial={{ y: 12, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -12, opacity: 0 }}
                  transition={{ duration: 0.4 }}
                  className="absolute inset-0 text-xs italic text-foreground/80 leading-snug"
                >
                  {SHAYARI[shayariIdx]}
                </motion.p>
              </AnimatePresence>
            </div>
          </CardContent>
        </Card>

        {/* Animation */}
        <Card className={`border-0 shadow-md overflow-hidden bg-gradient-to-br ${accent}`}>
          <CardContent className="p-6">
            {/* Heading row with rotate landscape clock trigger on the right */}
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-foreground/80 uppercase tracking-wider">
                {state.mode === 'study' ? '🌱 Focus Session' : '☕ Deep Work'}
              </p>
              <button
                onClick={openLandscapeClock}
                aria-label="Open horizontal flip clock"
                title="Open horizontal flip clock"
                className="w-8 h-8 rounded-full bg-foreground/5 hover:bg-foreground/10 inline-flex items-center justify-center text-foreground/70 hover:text-foreground transition"
              >
                <RotateCw className="w-4 h-4" />
              </button>
            </div>
            <div className="relative mx-auto w-56 h-56">
              {state.mode === 'study'
                ? <PlantSVG pct={overallPct} />
                : <CoffeeSVG pct={overallPct} running={state.running} />}
            </div>
            <div className="text-center mt-3 space-y-2">
              <p className="text-5xl font-bold tabular-nums text-foreground">{fmt(state.remainingMs)}</p>
              <Progress value={overallPct} className="h-2 max-w-xs mx-auto" />
              <p className="text-[11px] text-muted-foreground">
                {Math.floor(totalFocusedMs / 60000)} / {state.cfg.focus * state.cfg.cycles} min focused
              </p>
            </div>
          </CardContent>
        </Card>


        {/* Controls */}
        <div className="flex gap-2">
          {!state.running ? (
            <Button onClick={start} size="lg" className="flex-1 gap-2 h-14 text-base">
              <Play className="w-5 h-5" />
              {state.phase === 'idle' || state.phase === 'done' ? `Start ${state.cfg.focus * state.cfg.cycles}-min session` : 'Resume'}
            </Button>
          ) : (
            <Button onClick={pause} variant="secondary" size="lg" className="flex-1 gap-2 h-14 text-base">
              <Pause className="w-5 h-5" /> Pause
            </Button>
          )}
          <Button onClick={reset} variant="outline" size="lg" className="h-14 w-14" aria-label="Reset">
            <RotateCcw className="w-5 h-5" />
          </Button>
        </div>

        {/* Garden — grows with focused hours (Study mode only) */}
        {state.mode === 'study' && <Garden hours={totalFocusedMs / 3600000} />}

        <Card className="border-0 shadow-xs bg-accent/5">
          <CardContent className="p-4 space-y-2">
            <p className="text-sm font-semibold text-foreground">Tip · {state.mode === 'study' ? 'Pomodoro' : 'Deep Work'}</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {state.mode === 'study'
                ? 'Short focus cycles + breaks prevent burnout. Your sessions sync to Study Tracker and feed your Ranking streak.'
                : 'Longer cycles work best for deep work. Each completed cycle brews your coffee fuller — and counts toward your streak.'}
            </p>
          </CardContent>
        </Card>


        {/* Apple-style leaderboard toggle */}
        <div className="flex items-center justify-between px-4 py-3 rounded-2xl bg-card border border-border shadow-xs">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">Show me on Leaderboard</p>
            <p className="text-[11px] text-muted-foreground">Let friends see your streak & rank.</p>
          </div>
          <Switch checked={showOnLb} onCheckedChange={toggleLeaderboard} className="data-[state=checked]:bg-emerald-500" />
        </div>

        {/* See your rank — always at the very bottom */}
        <button
          onClick={() => navigate('/student/ranking')}
          className="w-full flex items-center justify-between px-4 py-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-rose-500/10 border border-amber-500/20 shadow-xs hover:shadow-md transition-all active:scale-[0.99]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-amber-600" />
            </div>
            <div className="text-left">
              <p className="text-sm font-bold text-foreground">See your rank</p>
              <p className="text-[11px] text-muted-foreground">Live leaderboard · {streak}-day streak</p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-muted-foreground" />
        </button>

      </div>

      <FlipClockOverlay
        open={showFlip}
        onClose={closeLandscapeClock}
        remainingMs={state.remainingMs}
        phaseLabel={phaseLabel}
        running={state.running}
        onToggleRun={() => (state.running ? pause() : start())}
        onReset={reset}
        cyclePct={overallPct}
        forceDeskClock={landscapeRequested}
      />

      {/* Cinematic break screen — auto-opens during break phase */}
      <BreakOverlay
        open={state.phase === 'break' && !showFlip}
        onClose={() => {
          // Skip break early → jump to next focus cycle
          setState((prev) => {
            if (prev.phase !== 'break') return prev;
            const nextCycle = prev.cycle + 1;
            return { ...prev, phase: 'focus', cycle: nextCycle, remainingMs: prev.cfg.focus * 60 * 1000, lastTick: Date.now() };
          });
        }}
        remainingMs={state.remainingMs}
        totalMs={state.cfg.break * 60 * 1000}
        running={state.running}
        onToggleRun={() => (state.running ? pause() : start())}
        weekData={weekFocused}
      />
    </div>
  );
};


export default StudyTimer;
