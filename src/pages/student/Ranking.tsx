import { useMemo } from 'react';
import { useNavigate, useSearchParams } from '@/lib/router-compat';
import { ArrowLeft, Flame, Crown, Medal, MapPin, Globe, Building2, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { motion } from 'framer-motion';
import { subDays, format } from 'date-fns';

type Scope = 'area' | 'state' | 'india';

const scopes: { id: Scope; label: string; icon: any }[] = [
  { id: 'area', label: 'My Area', icon: MapPin },
  { id: 'state', label: 'My State', icon: Building2 },
  { id: 'india', label: 'All India', icon: Globe },
];

const Ranking = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [params, setParams] = useSearchParams();
  const scope = (params.get('scope') as Scope) || 'area';
  const p = profile as any;

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ['ranking', scope, p?.pin_code, p?.city],
    queryFn: async () => {
      // 1) Fetch candidate profiles based on scope
      let q = supabase.from('profiles_public').select('user_id, display_name, avatar_url, username, city, pin_code, study_sessions');
      if (scope === 'area' && p?.pin_code) q = q.eq('pin_code', p.pin_code);
      else if (scope === 'state' && p?.city) q = q.eq('city', p.city);
      // 'india' = no filter
      const { data: profiles } = await q.limit(500);
      if (!profiles?.length) return [];

      // 2) Pull last-7-days study_logs for these users
      const sevenDaysAgo = format(subDays(new Date(), 7), 'yyyy-MM-dd');
      const userIds = profiles.map((x: any) => x.user_id);
      const { data: logs } = await supabase
        .from('study_logs')
        .select('user_id, date, hours')
        .in('user_id', userIds)
        .gte('date', sevenDaysAgo);

      // 3) Aggregate per user — streak (consecutive days with hours > 0 ending today/yesterday) + weekly minutes
      const todayStr = format(new Date(), 'yyyy-MM-dd');
      const yStr = format(subDays(new Date(), 1), 'yyyy-MM-dd');
      const byUser = new Map<string, { days: Set<string>; minutes: number }>();
      for (const l of logs || []) {
        const u = (l as any).user_id;
        if (!byUser.has(u)) byUser.set(u, { days: new Set(), minutes: 0 });
        const entry = byUser.get(u)!;
        if (Number((l as any).hours) > 0) entry.days.add((l as any).date);
        entry.minutes += Number((l as any).hours) * 60;
      }

      const computeStreak = (days: Set<string>) => {
        let s = 0;
        for (let i = 0; i < 30; i++) {
          const d = format(subDays(new Date(), i), 'yyyy-MM-dd');
          if (days.has(d)) s++;
          else if (i === 0 && days.has(yStr)) continue;
          else break;
        }
        return s;
      };

      return profiles
        .map((pf: any) => {
          const agg = byUser.get(pf.user_id) || { days: new Set<string>(), minutes: 0 };
          return {
            ...pf,
            streak: computeStreak(agg.days),
            weekMinutes: Math.round(agg.minutes),
          };
        })
        .filter((x: any) => x.streak > 0 || x.weekMinutes > 0)
        .sort((a: any, b: any) => b.streak - a.streak || b.weekMinutes - a.weekMinutes)
        .slice(0, 100);
    },
  });

  const myRank = useMemo(() => rows.findIndex((r: any) => r.user_id === user?.id), [rows, user]);
  const myRow: any = myRank >= 0 ? rows[myRank] : null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30 pb-10">
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-lg border-b border-border px-4 py-3">
        <div className="flex items-center gap-3 max-w-2xl mx-auto">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-lg font-bold text-foreground">Ranking 🏆</h1>
            <p className="text-xs text-muted-foreground">Ranked by current study streak</p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-4 space-y-4">
        {/* Scope toggle */}
        <div className="grid grid-cols-3 gap-2">
          {scopes.map((s) => {
            const Icon = s.icon;
            const active = scope === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setParams({ scope: s.id })}
                className={`flex flex-col items-center gap-1 p-3 rounded-2xl transition-all ${
                  active
                    ? 'bg-accent text-accent-foreground shadow-md'
                    : 'bg-card border border-border text-foreground hover:bg-muted/50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-xs font-semibold">{s.label}</span>
              </button>
            );
          })}
        </div>

        {/* You row */}
        {myRow && (
          <Card className="border-accent/30 shadow-xs bg-gradient-to-r from-accent/10 to-accent/5">
            <CardContent className="p-3 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-accent text-accent-foreground flex items-center justify-center font-bold text-sm">
                #{myRank + 1}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">You</p>
                <p className="text-[11px] text-muted-foreground">{myRow.weekMinutes} min this week</p>
              </div>
              <Badge className="bg-warning text-warning-foreground border-0 gap-1">
                <Flame className="w-3 h-3" /> {myRow.streak}
              </Badge>
            </CardContent>
          </Card>
        )}

        {/* Leaderboard */}
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Flame className="w-10 h-10 mx-auto text-muted-foreground mb-2" />
              <p className="text-sm font-semibold text-foreground mb-1">No rankings yet</p>
              <p className="text-xs text-muted-foreground mb-4">
                Be the first to start a streak in your {scope === 'area' ? 'area' : scope === 'state' ? 'city' : 'region'}.
              </p>
              <Button onClick={() => navigate('/student/study-timer')}>Start Focus Session</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {rows.map((r: any, idx: number) => {
              const isMe = r.user_id === user?.id;
              const rankIcon =
                idx === 0 ? <Crown className="w-4 h-4 text-yellow-500" /> :
                idx === 1 ? <Medal className="w-4 h-4 text-slate-400" /> :
                idx === 2 ? <Medal className="w-4 h-4 text-amber-700" /> : null;
              return (
                <motion.div
                  key={r.user_id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.02, 0.4) }}
                >
                  <Card className={`border-0 shadow-xs ${isMe ? 'ring-2 ring-accent/40' : ''}`}>
                    <CardContent className="p-3 flex items-center gap-3">
                      <div className="w-8 text-center font-bold text-sm text-muted-foreground">
                        {rankIcon || `#${idx + 1}`}
                      </div>
                      {r.avatar_url ? (
                        <img src={r.avatar_url} alt="" className="w-10 h-10 rounded-full object-cover" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
                          <User className="w-5 h-5 text-accent" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {r.display_name || r.username || 'Student'}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {r.weekMinutes} min · {scope === 'india' ? r.city || '—' : r.pin_code || r.city || '—'}
                        </p>
                      </div>
                      <Badge variant="secondary" className="gap-1 text-xs">
                        <Flame className="w-3 h-3 text-orange-500" /> {r.streak}
                      </Badge>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Ranking;
