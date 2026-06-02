import { supabase } from '@/integrations/supabase/client';

const QUEUE_KEY = 'study_logs_pending_v1';
const SESSION_KEY = 'study_sessions_pending_v1';
const TIMER_CFG_KEY = 'timer_settings_pending_v1';

export interface PendingTimerCfg {
  mode: 'study' | 'work';
  focus_minutes: number;
  break_minutes: number;
  cycles: number;
  ts: number;
}

export const queueTimerCfg = (cfg: Omit<PendingTimerCfg, 'ts'>) => {
  try {
    const raw = localStorage.getItem(TIMER_CFG_KEY);
    const q: PendingTimerCfg[] = raw ? JSON.parse(raw) : [];
    const next = q.filter((c) => c.mode !== cfg.mode);
    next.push({ ...cfg, ts: Date.now() });
    localStorage.setItem(TIMER_CFG_KEY, JSON.stringify(next));
  } catch {}
};

export const flushTimerCfg = async (userId: string): Promise<number> => {
  try {
    const raw = localStorage.getItem(TIMER_CFG_KEY);
    if (!raw) return 0;
    const q: PendingTimerCfg[] = JSON.parse(raw);
    if (!q.length) return 0;
    let pushed = 0;
    for (const cfg of q) {
      const { error } = await supabase
        .from('user_timer_settings')
        .upsert(
          {
            user_id: userId,
            mode: cfg.mode,
            focus_minutes: cfg.focus_minutes,
            break_minutes: cfg.break_minutes,
            cycles: cfg.cycles,
            updated_at: new Date().toISOString(),
          } as any,
          { onConflict: 'user_id,mode' },
        );
      if (error) break;
      pushed++;
    }
    if (pushed === q.length) localStorage.removeItem(TIMER_CFG_KEY);
    return pushed;
  } catch { return 0; }
};


export interface PendingLog {
  date: string; // yyyy-MM-dd
  hours: number;
  subject?: string | null;
  notes?: string | null;
  ts: number;
  /** When true, on flush the hours are ADDED to whatever already exists for that date in the DB. */
  additive?: boolean;
}

const read = (): PendingLog[] => {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
  } catch {
    return [];
  }
};

const write = (q: PendingLog[]) => {
  try { localStorage.setItem(QUEUE_KEY, JSON.stringify(q)); } catch {}
};

export const getQueue = (): PendingLog[] => read();

export const queueLog = (log: Omit<PendingLog, 'ts'>) => {
  const q = read();
  const existing = q.find((l) => l.date === log.date);
  if (existing && (log.additive || existing.additive)) {
    // Combine into a single additive entry so we never lose hours across multiple offline completions
    existing.hours = Number(existing.hours || 0) + Number(log.hours || 0);
    existing.additive = true;
    existing.subject = log.subject ?? existing.subject;
    existing.notes = log.notes ?? existing.notes;
    existing.ts = Date.now();
    write(q);
    return;
  }
  const next = q.filter((l) => l.date !== log.date); // upsert by date
  next.push({ ...log, ts: Date.now() });
  write(next);
};

export const removeFromQueue = (date: string) => {
  write(read().filter(l => l.date !== date));
};

export const queueSessionIncrement = () => {
  try {
    const cur = parseInt(localStorage.getItem(SESSION_KEY) || '0', 10) || 0;
    localStorage.setItem(SESSION_KEY, String(cur + 1));
  } catch {
    // Ignore storage errors
  }
};

export const flushPending = async (userId: string): Promise<{ logs: number; sessions: number }> => {
  let pushedLogs = 0;
  let pushedSessions = 0;

  // Flush logs — single-query upsert keyed on (user_id, date) so duplicates can't happen
  const q = read();
  for (const log of q) {
    try {
      let hoursToWrite = Number(log.hours) || 0;
      if (log.additive) {
        // Read current DB value and add the queued delta — prevents double-counting AND prevents overwrite
        const { data: existing } = await supabase
          .from('study_logs')
          .select('hours')
          .eq('user_id', userId)
          .eq('date', log.date)
          .maybeSingle();
        hoursToWrite = Number((existing as any)?.hours || 0) + hoursToWrite;
      }
      const { error } = await supabase
        .from('study_logs')
        .upsert(
          {
            user_id: userId,
            date: log.date,
            hours: hoursToWrite,
            subject: log.subject || null,
            notes: log.notes || null,
          },
          { onConflict: 'user_id,date' }
        );
      if (error) throw error;
      removeFromQueue(log.date);
      pushedLogs++;
    } catch {
      // Stop on first failure — keep queue intact for retry
      break;
    }
  }

  // Flush session counter increments
  try {
    const pendingSessions = parseInt(localStorage.getItem(SESSION_KEY) || '0', 10) || 0;
    if (pendingSessions > 0) {
      const { data: prof } = await supabase
        .from('profiles')
        .select('study_sessions')
        .eq('user_id', userId)
        .maybeSingle();
      const next = ((prof as any)?.study_sessions || 0) + pendingSessions;
      const { error } = await supabase
        .from('profiles')
        .update({ study_sessions: next } as any)
        .eq('user_id', userId);
      if (!error) {
        localStorage.setItem(SESSION_KEY, '0');
        pushedSessions = pendingSessions;
      }
    }
  } catch {
    // Ignore session flush errors
  }

  // Also flush queued timer settings (best-effort)
  try { await flushTimerCfg(userId); } catch {}

  return { logs: pushedLogs, sessions: pushedSessions };
};

