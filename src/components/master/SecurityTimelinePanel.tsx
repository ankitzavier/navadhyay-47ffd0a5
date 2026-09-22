import { useMemo, useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/contexts/AuthContext';
import {
  ShieldCheck, Phone, EyeOff, KeyRound, Radio, Lock, AlertTriangle, ChevronRight,
  Search, ArrowDownUp, CheckCircle2, Circle,
} from 'lucide-react';

type Severity = 'high' | 'medium' | 'low';

interface SecurityFix {
  id: string;
  date: string; // ISO
  title: string;
  plain: string;
  why: string;
  severity: Severity;
  icon: any;
  affects: { label: string; tab?: string; href?: string }[];
}

const FIXES: SecurityFix[] = [
  {
    id: 'owner-phones',
    date: '2026-06-06',
    title: 'Owner phone numbers are now private',
    plain: 'Phone numbers for libraries, hostels and PGs are no longer readable from listing pages. Students must use the in-app chat or a one-tap "Call" button that fetches the number securely.',
    why: 'Stops scrapers and spammers from harvesting owner contact numbers.',
    severity: 'high',
    icon: Phone,
    affects: [
      { label: 'Libraries', tab: 'listings' },
      { label: 'Hostels & PGs', tab: 'listings' },
      { label: 'Chat Hub', tab: 'users' },
    ],
  },
  {
    id: 'listing-mask',
    date: '2026-06-06',
    title: 'Hidden contact & address on marketplace posts',
    plain: 'When a seller ticks "Hide my contact" or "Hide my address", we now wipe those fields from the database — not just hide them in the UI.',
    why: 'Earlier the data was still readable through the API even when hidden on screen.',
    severity: 'high',
    icon: EyeOff,
    affects: [
      { label: 'Marketplace listings', tab: 'listings' },
      { label: 'Moderation queue', tab: 'moderation' },
    ],
  },
  {
    id: 'invite-tokens',
    date: '2026-06-06',
    title: 'Workspace invite codes locked down',
    plain: 'Invite tokens and codes for staff workspaces can no longer be read by regular users — only by the owner who created them.',
    why: 'Prevents anyone from joining a private workspace using a stolen invite link.',
    severity: 'high',
    icon: KeyRound,
    affects: [{ label: 'Workspace', tab: 'workspace' }],
  },
  {
    id: 'realtime-profiles',
    date: '2026-06-06',
    title: 'Live profile updates trimmed to safe fields',
    plain: 'Real-time updates on profiles now broadcast only name, photo, username and verified status — phone numbers, emails and other private info stay server-side.',
    why: 'Even brief broadcasts could leak sensitive fields to other connected clients.',
    severity: 'medium',
    icon: Radio,
    affects: [
      { label: 'Users tab', tab: 'users' },
      { label: 'Home overview', tab: 'home' },
    ],
  },
  {
    id: 'realtime-auth',
    date: '2026-06-06',
    title: 'Real-time channels require sign-in',
    plain: 'Anonymous visitors can no longer subscribe to live database channels. Only signed-in users receive realtime events.',
    why: 'Closes a side-channel an unauthenticated viewer could use to watch activity.',
    severity: 'medium',
    icon: Lock,
    affects: [{ label: 'All live dashboards', tab: 'home' }],
  },
  {
    id: 'adult-moderation',
    date: '2026-06-05',
    title: '18+ posts queued for manual approval',
    plain: 'Any listing tagged 18+ or "adult" is now auto-flagged and hidden from everyone until the Super Admin approves it from the Moderation queue.',
    why: 'Prevents adult content from being live-visible to students before review.',
    severity: 'medium',
    icon: AlertTriangle,
    affects: [
      { label: 'Moderation queue', tab: 'moderation' },
      { label: 'Marketplace listings', tab: 'listings' },
    ],
  },
  {
    id: 'admin-approval',
    date: '2026-06-03',
    title: 'New admin signups need Super Admin approval',
    plain: 'When someone signs up as an admin, their account stays in a pending state until you approve it from "Admin Requests". They can\'t access library data before then.',
    why: 'Stops random signups from being treated as trusted library owners.',
    severity: 'high',
    icon: ShieldCheck,
    affects: [
      { label: 'Admin Requests', tab: 'admin-approvals' },
      { label: 'Users tab', tab: 'users' },
    ],
  },
];

const sevStyles: Record<Severity, string> = {
  high: 'bg-red-500/10 text-red-600 border-red-500/30 dark:text-red-400',
  medium: 'bg-amber-500/10 text-amber-700 border-amber-500/30 dark:text-amber-400',
  low: 'bg-sky-500/10 text-sky-700 border-sky-500/30 dark:text-sky-400',
};

const sevLabel: Record<Severity, string> = {
  high: 'Critical',
  medium: 'Important',
  low: 'Minor',
};

type SevFilter = 'all' | Severity;
type SortMode = 'newest' | 'oldest';

interface Props {
  onJump?: (tab: string) => void;
}

export function SecurityTimelinePanel({ onJump }: Props) {
  const { user } = useAuth();
  const storageKey = `navadhyay_sec_read_${user?.id || 'guest'}`;

  const [read, setRead] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState('');
  const [sev, setSev] = useState<SevFilter>('all');
  const [sort, setSort] = useState<SortMode>('newest');
  const [hideRead, setHideRead] = useState(false);

  // Load saved progress per admin
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) setRead(JSON.parse(raw));
      else setRead({});
    } catch {
      setRead({});
    }
  }, [storageKey]);

  const persist = (next: Record<string, boolean>) => {
    setRead(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* noop */ }
  };

  const toggleRead = (id: string) => persist({ ...read, [id]: !read[id] });
  const markAll = (value: boolean) => {
    const next: Record<string, boolean> = {};
    FIXES.forEach((f) => { next[f.id] = value; });
    persist(next);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = FIXES.filter((f) => {
      if (sev !== 'all' && f.severity !== sev) return false;
      if (hideRead && read[f.id]) return false;
      if (!q) return true;
      return (
        f.title.toLowerCase().includes(q) ||
        f.plain.toLowerCase().includes(q) ||
        f.why.toLowerCase().includes(q) ||
        f.affects.some((a) => a.label.toLowerCase().includes(q))
      );
    });
    list = [...list].sort((a, b) =>
      sort === 'newest' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date),
    );
    return list;
  }, [query, sev, sort, hideRead, read]);

  const total = FIXES.length;
  const readCount = FIXES.filter((f) => read[f.id]).length;
  const progressPct = Math.round((readCount / total) * 100);

  const sevChips: { key: SevFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'high', label: 'Critical' },
    { key: 'medium', label: 'Important' },
    { key: 'low', label: 'Minor' },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 py-4 space-y-4 pb-24">
      {/* Header + progress */}
      <div className="rounded-2xl bg-gradient-to-br from-emerald-500/10 via-sky-500/10 to-indigo-500/10 border border-border p-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-base font-bold text-foreground">Security timeline</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Privacy & safety fixes in plain English. Mark each one as read so you can track what you've reviewed.
            </p>
            <div className="mt-2.5">
              <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1">
                <span>{readCount} of {total} reviewed</span>
                <span>{progressPct}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
            <div className="flex gap-2 mt-3">
              <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => markAll(true)}>
                Mark all read
              </Button>
              {readCount > 0 && (
                <Button size="sm" variant="ghost" className="h-7 text-[11px]" onClick={() => markAll(false)}>
                  Reset
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search fixes (e.g. phone, invite, profile)"
            className="pl-9 h-10"
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto -mx-1 px-1 pb-1">
          {sevChips.map((c) => (
            <button
              key={c.key}
              onClick={() => setSev(c.key)}
              className={`shrink-0 px-3 h-8 rounded-full text-xs font-medium border transition-colors ${
                sev === c.key
                  ? 'bg-foreground text-background border-foreground'
                  : 'bg-background text-foreground border-border hover:bg-muted'
              }`}
            >
              {c.label}
            </button>
          ))}
          <button
            onClick={() => setSort(sort === 'newest' ? 'oldest' : 'newest')}
            className="shrink-0 ml-auto inline-flex items-center gap-1 px-3 h-8 rounded-full text-xs font-medium border border-border hover:bg-muted"
            title="Toggle date sort"
          >
            <ArrowDownUp className="w-3.5 h-3.5" />
            {sort === 'newest' ? 'Newest' : 'Oldest'}
          </button>
        </div>
        <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
          <Checkbox checked={hideRead} onCheckedChange={(v) => setHideRead(!!v)} />
          Hide items I've already read
        </label>
      </div>

      {/* Timeline */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-sm text-muted-foreground">
            No security fixes match your filters.
          </CardContent>
        </Card>
      ) : (
        <div className="relative pl-5">
          <div className="absolute left-2 top-1 bottom-1 w-px bg-border" aria-hidden />
          <ol className="space-y-3">
            {filtered.map((fix) => {
              const Icon = fix.icon;
              const isRead = !!read[fix.id];
              return (
                <li key={fix.id} className="relative">
                  <span
                    className={`absolute -left-[14px] top-4 w-3 h-3 rounded-full border-2 ${
                      isRead ? 'bg-emerald-500 border-emerald-500' : 'bg-background border-emerald-500'
                    }`}
                    aria-hidden
                  />
                  <Card className={`overflow-hidden transition-opacity ${isRead ? 'opacity-70' : ''}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4 text-foreground" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline" className={`text-[10px] ${sevStyles[fix.severity]}`}>
                              {sevLabel[fix.severity]}
                            </Badge>
                            <span className="text-[11px] text-muted-foreground">
                              {new Date(fix.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                            </span>
                            {isRead && (
                              <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-400">
                                Read
                              </Badge>
                            )}
                          </div>
                          <p className={`text-sm font-semibold mt-1.5 leading-snug ${isRead ? 'text-muted-foreground line-through decoration-1' : 'text-foreground'}`}>
                            {fix.title}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                            {fix.plain}
                          </p>
                          <p className="text-[11px] text-muted-foreground/80 italic mt-1.5">
                            Why it matters: {fix.why}
                          </p>
                          <div className="flex flex-wrap gap-1.5 mt-3">
                            {fix.affects.map((a) => (
                              <Button
                                key={a.label}
                                size="sm"
                                variant="outline"
                                className="h-7 px-2.5 text-[11px] gap-1"
                                onClick={() => a.tab && onJump?.(a.tab)}
                              >
                                {a.label}
                                <ChevronRight className="w-3 h-3" />
                              </Button>
                            ))}
                          </div>
                          <button
                            onClick={() => toggleRead(fix.id)}
                            className={`mt-3 inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 h-7 rounded-full border transition-colors ${
                              isRead
                                ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-400'
                                : 'bg-background text-foreground border-border hover:bg-muted'
                            }`}
                          >
                            {isRead ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                            {isRead ? 'Marked as read' : 'Mark as read'}
                          </button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      <p className="text-[11px] text-muted-foreground text-center pt-2">
        Your read progress is saved on this device for your admin account.
      </p>
    </div>
  );
}

export default SecurityTimelinePanel;
