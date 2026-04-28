import { supabase } from '@/integrations/supabase/client';

const QUEUE_KEY = 'study_logs_pending_v1';
const SESSION_KEY = 'study_sessions_pending_v1';

export interface PendingLog {
  date: string; // yyyy-MM-dd
  hours: number;
  subject?: string | null;
  notes?: string | null;
  ts: number;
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
  const q = read().filter(l => l.date !== log.date); // upsert by date
  q.push({ ...log, ts: Date.now() });
  write(q);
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

  // Flush logs
  const q = read();
  for (const log of q) {
    try {
      // Upsert by (user_id, date)
      const { data: existing } = await supabase
        .from('study_logs')
        .select('id')
        .eq('user_id', userId)
        .eq('date', log.date)
        .maybeSingle();
      if (existing) {
        const { error } = await supabase.from('study_logs').update({
          hours: log.hours,
          subject: log.subject || null,
          notes: log.notes || null,
        }).eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('study_logs').insert({
          user_id: userId,
          date: log.date,
          hours: log.hours,
          subject: log.subject || null,
          notes: log.notes || null,
        });
        if (error) throw error;
      }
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

  return { logs: pushedLogs, sessions: pushedSessions };
};
