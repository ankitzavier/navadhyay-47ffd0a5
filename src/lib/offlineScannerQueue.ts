import { supabase } from '@/integrations/supabase/client';

const QUEUE_KEY = 'scanner_events_pending_v1';
const MEMBER_CACHE_KEY = 'scanner_member_cache_v1';
const ACTIVE_KEY = 'scanner_active_sessions_v1';

export type ScannerQueueAction = 'entry' | 'exit';

export interface CachedScannerMember {
  libraryId: string;
  memberId: string;
  uniqueCode: string;
  name: string;
  phone?: string | null;
  status?: string | null;
  cachedAt: string;
}

export interface QueuedScannerEvent {
  id: string;
  action: ScannerQueueAction;
  libraryId: string;
  memberId: string;
  memberCode: string;
  memberName: string;
  queuedAt: string;
  entryTime: string;
  exitTime?: string;
}

interface ActiveScannerSession {
  libraryId: string;
  memberId: string;
  memberCode: string;
  memberName: string;
  entryTime: string;
}

const readJson = <T,>(key: string, fallback: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback));
  } catch {
    return fallback;
  }
};

const writeJson = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors for offline cache helpers
  }
};

const makeId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
};

const activeKey = (libraryId: string, memberId: string) => `${libraryId}:${memberId}`;

const readQueue = () => readJson<QueuedScannerEvent[]>(QUEUE_KEY, []);
const writeQueue = (queue: QueuedScannerEvent[]) => writeJson(QUEUE_KEY, queue);

const readMembers = () => readJson<CachedScannerMember[]>(MEMBER_CACHE_KEY, []);
const writeMembers = (members: CachedScannerMember[]) => writeJson(MEMBER_CACHE_KEY, members);

const readActiveSessions = () => readJson<Record<string, ActiveScannerSession>>(ACTIVE_KEY, {});
const writeActiveSessions = (sessions: Record<string, ActiveScannerSession>) => writeJson(ACTIVE_KEY, sessions);

export const getPendingScannerEvents = (libraryId?: string) => {
  const queue = readQueue();
  return libraryId ? queue.filter((item) => item.libraryId === libraryId) : queue;
};

export const getCachedScannerMember = (libraryId: string, code: string) => {
  const clean = code.trim().toUpperCase();
  return readMembers().find((member) => member.libraryId === libraryId && member.uniqueCode.toUpperCase() === clean) || null;
};

export const cacheScannerMember = (member: Omit<CachedScannerMember, 'cachedAt'>) => {
  const members = readMembers().filter(
    (item) => !(item.libraryId === member.libraryId && item.uniqueCode.toUpperCase() === member.uniqueCode.toUpperCase())
  );
  members.unshift({ ...member, uniqueCode: member.uniqueCode.trim(), cachedAt: new Date().toISOString() });
  writeMembers(members.slice(0, 4000));
};

export const cacheScannerMembers = (members: Array<Omit<CachedScannerMember, 'cachedAt'>>) => {
  const existing = readMembers();
  const merged = new Map<string, CachedScannerMember>();

  existing.forEach((member) => {
    merged.set(`${member.libraryId}:${member.uniqueCode.toUpperCase()}`, member);
  });

  members.forEach((member) => {
    merged.set(`${member.libraryId}:${member.uniqueCode.toUpperCase()}`, {
      ...member,
      uniqueCode: member.uniqueCode.trim(),
      cachedAt: new Date().toISOString(),
    });
  });

  writeMembers(Array.from(merged.values()).slice(-4000));
};

export const noteActiveScannerEntry = (session: Omit<ActiveScannerSession, 'entryTime'> & { entryTime?: string }) => {
  const sessions = readActiveSessions();
  sessions[activeKey(session.libraryId, session.memberId)] = {
    ...session,
    entryTime: session.entryTime || new Date().toISOString(),
  };
  writeActiveSessions(sessions);
};

export const clearActiveScannerEntry = (libraryId: string, memberId: string) => {
  const sessions = readActiveSessions();
  delete sessions[activeKey(libraryId, memberId)];
  writeActiveSessions(sessions);
};

export const getActiveScannerEntry = (libraryId: string, memberId: string) => {
  const sessions = readActiveSessions();
  return sessions[activeKey(libraryId, memberId)] || null;
};

export const queueOfflineScannerEvent = ({
  action,
  libraryId,
  memberId,
  memberCode,
  memberName,
}: {
  action: ScannerQueueAction;
  libraryId: string;
  memberId: string;
  memberCode: string;
  memberName: string;
}) => {
  const now = new Date().toISOString();
  const queue = readQueue();
  const active = getActiveScannerEntry(libraryId, memberId);

  if (action === 'entry') {
    if (active) {
      return { ok: false as const, reason: 'already_active' as const };
    }

    noteActiveScannerEntry({ libraryId, memberId, memberCode, memberName, entryTime: now });
    const event: QueuedScannerEvent = {
      id: makeId(),
      action,
      libraryId,
      memberId,
      memberCode,
      memberName,
      queuedAt: now,
      entryTime: now,
    };
    queue.push(event);
    writeQueue(queue);
    return { ok: true as const, event };
  }

  if (!active) {
    return { ok: false as const, reason: 'not_active' as const };
  }

  clearActiveScannerEntry(libraryId, memberId);
  const event: QueuedScannerEvent = {
    id: makeId(),
    action,
    libraryId,
    memberId,
    memberCode,
    memberName,
    queuedAt: now,
    entryTime: active.entryTime,
    exitTime: now,
  };
  queue.push(event);
  writeQueue(queue);
  return { ok: true as const, event };
};

const removeQueuedEvent = (id: string) => {
  writeQueue(readQueue().filter((item) => item.id !== id));
};

const syncEntryEvent = async (event: QueuedScannerEvent) => {
  const { data: existing, error: existingError } = await supabase
    .from('attendance_logs')
    .select('id')
    .eq('member_id', event.memberId)
    .eq('library_id', event.libraryId)
    .is('exit_time', null)
    .maybeSingle();

  if (existingError) throw existingError;
  if (existing) return;

  const { data: seat, error: seatError } = await supabase
    .from('seats')
    .select('id, seat_number')
    .eq('library_id', event.libraryId)
    .eq('is_occupied', false)
    .order('seat_number')
    .limit(1)
    .maybeSingle();

  if (seatError) throw seatError;

  const { error: insertError } = await supabase.from('attendance_logs').insert({
    member_id: event.memberId,
    library_id: event.libraryId,
    entry_time: event.entryTime,
    seat_number: seat?.seat_number ?? null,
  });

  if (insertError) throw insertError;

  if (seat) {
    const { error: seatUpdateError } = await supabase
      .from('seats')
      .update({ is_occupied: true, current_member_id: event.memberId })
      .eq('id', seat.id);
    if (seatUpdateError) throw seatUpdateError;
  }
};

const syncExitEvent = async (
  event: QueuedScannerEvent,
  pricingModel?: string | null,
  hourlyRate?: number | null
) => {
  const exitTime = event.exitTime || event.queuedAt;

  const { data: openLog, error: logError } = await supabase
    .from('attendance_logs')
    .select('*')
    .eq('member_id', event.memberId)
    .eq('library_id', event.libraryId)
    .is('exit_time', null)
    .order('entry_time', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (logError) throw logError;

  const entryTime = openLog?.entry_time || event.entryTime;
  const durationMinutes = Math.max(
    1,
    Math.round((new Date(exitTime).getTime() - new Date(entryTime).getTime()) / 60000)
  );

  if (openLog) {
    const { error: updateError } = await supabase
      .from('attendance_logs')
      .update({ exit_time: exitTime, duration_minutes: durationMinutes })
      .eq('id', openLog.id);

    if (updateError) throw updateError;

    if (openLog.seat_number) {
      const { error: seatReleaseError } = await supabase
        .from('seats')
        .update({ is_occupied: false, current_member_id: null })
        .eq('library_id', event.libraryId)
        .eq('seat_number', openLog.seat_number);
      if (seatReleaseError) throw seatReleaseError;
    }
  } else {
    const { error: insertError } = await supabase.from('attendance_logs').insert({
      member_id: event.memberId,
      library_id: event.libraryId,
      entry_time: entryTime,
      exit_time: exitTime,
      duration_minutes: durationMinutes,
    });
    if (insertError) throw insertError;
  }

  if (pricingModel !== 'monthly' && hourlyRate) {
    const hours = Math.ceil(durationMinutes / 60);
    const amount = hours * Number(hourlyRate);
    const { error: billingError } = await supabase.from('billing_records').insert({
      member_id: event.memberId,
      library_id: event.libraryId,
      amount,
      billing_type: 'hourly',
      description: `${hours}h session`,
    });
    if (billingError) throw billingError;
  }
};

export const syncOfflineScannerQueue = async ({
  libraryId,
  pricingModel,
  hourlyRate,
}: {
  libraryId: string;
  pricingModel?: string | null;
  hourlyRate?: number | null;
}) => {
  const pending = readQueue()
    .filter((item) => item.libraryId === libraryId)
    .sort((a, b) => new Date(a.queuedAt).getTime() - new Date(b.queuedAt).getTime());

  let synced = 0;
  let failed = 0;

  for (const event of pending) {
    try {
      if (event.action === 'entry') {
        await syncEntryEvent(event);
        noteActiveScannerEntry({
          libraryId: event.libraryId,
          memberId: event.memberId,
          memberCode: event.memberCode,
          memberName: event.memberName,
          entryTime: event.entryTime,
        });
      } else {
        await syncExitEvent(event, pricingModel, hourlyRate);
        clearActiveScannerEntry(event.libraryId, event.memberId);
      }

      removeQueuedEvent(event.id);
      synced += 1;
    } catch {
      failed += 1;
      break;
    }
  }

  return {
    synced,
    failed,
    remaining: getPendingScannerEvents(libraryId).length,
  };
};