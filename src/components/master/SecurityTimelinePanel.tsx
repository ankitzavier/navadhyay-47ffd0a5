import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  ShieldCheck, Phone, EyeOff, KeyRound, Radio, Lock, AlertTriangle, ChevronRight,
} from 'lucide-react';

type Severity = 'high' | 'medium' | 'low';

interface SecurityFix {
  id: string;
  date: string; // ISO
  title: string;
  plain: string; // simple explanation
  why: string; // why it matters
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
    affects: [
      { label: 'Workspace', tab: 'workspace' },
    ],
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
    affects: [
      { label: 'All live dashboards', tab: 'home' },
    ],
  },
  {
    id: 'adult-moderation',
    date: '2026-06-05',
    title: '18+ posts queued for manual approval',
    plain: 'Any listing tagged 18+ or "adult" is now auto-flagged and hidden from everyone until a master admin approves it from the Moderation queue.',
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
    title: 'New admin signups need master approval',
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

interface Props {
  onJump?: (tab: string) => void;
}

export function SecurityTimelinePanel({ onJump }: Props) {
  return (
    <div className="max-w-3xl mx-auto px-4 py-4 space-y-4 pb-24">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-br from-emerald-500/10 via-sky-500/10 to-indigo-500/10 border border-border p-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-foreground">Security timeline</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Every privacy and safety fix we ship, in plain English. Tap a chip to jump to the part of the app it affects.
            </p>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div className="relative pl-5">
        <div className="absolute left-2 top-1 bottom-1 w-px bg-border" aria-hidden />
        <ol className="space-y-3">
          {FIXES.map((fix) => {
            const Icon = fix.icon;
            return (
              <li key={fix.id} className="relative">
                <span className="absolute -left-[14px] top-4 w-3 h-3 rounded-full bg-background border-2 border-emerald-500" aria-hidden />
                <Card className="overflow-hidden">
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
                        </div>
                        <p className="text-sm font-semibold text-foreground mt-1.5 leading-snug">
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
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ol>
      </div>

      <p className="text-[11px] text-muted-foreground text-center pt-2">
        Updated automatically when new security fixes ship.
      </p>
    </div>
  );
}

export default SecurityTimelinePanel;
