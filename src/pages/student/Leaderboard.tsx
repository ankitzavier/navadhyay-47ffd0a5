import { useNavigate } from '@/lib/router-compat';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft, Trophy, Medal, Flame, Crown, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import StudentBottomNav from '@/components/StudentBottomNav';
import UsernameLabel from '@/components/UsernameLabel';
import { motion } from 'framer-motion';

interface LeaderEntry {
  member_id: string;
  name: string;
  username: string | null;
  streak: number;
  totalDays: number;
}

interface FocusEntry {
  user_id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
  study_sessions: number;
}

const Leaderboard = () => {
  const navigate = useNavigate();

  const { data: leaderboard, isLoading } = useQuery({
    queryKey: ['leaderboard'],
    queryFn: async () => {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const { data: logs } = await supabase
        .from('attendance_logs')
        .select('member_id, entry_time')
        .gte('entry_time', thirtyDaysAgo.toISOString())
        .order('entry_time', { ascending: false });
      if (!logs?.length) return [];
      const memberDays: Record<string, Set<string>> = {};
      logs.forEach(l => {
        const day = new Date(l.entry_time).toISOString().split('T')[0];
        if (!memberDays[l.member_id]) memberDays[l.member_id] = new Set();
        memberDays[l.member_id].add(day);
      });
      const entries: { member_id: string; streak: number; totalDays: number }[] = [];
      for (const [member_id, daysSet] of Object.entries(memberDays)) {
        const days = [...daysSet].sort().reverse();
        let streak = 0;
        const today = new Date().toISOString().split('T')[0];
        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
        for (const day of days) {
          if (streak === 0 && day !== today && day !== yesterday) break;
          const expected = new Date();
          expected.setDate(expected.getDate() - streak);
          if (day === expected.toISOString().split('T')[0]) streak++;
          else break;
        }
        entries.push({ member_id, streak, totalDays: days.length });
      }
      entries.sort((a, b) => b.streak - a.streak || b.totalDays - a.totalDays);
      const top20 = entries.slice(0, 20);
      const memberIds = top20.map(e => e.member_id);
      const { data: members } = await supabase.from('members').select('id, name, library_id, unique_code').in('id', memberIds);
      const { data: smRows } = members?.length
        ? await supabase.from('student_memberships').select('library_id, unique_code, student_user_id')
            .in('unique_code', members.map(m => m.unique_code))
        : { data: [] as any[] };
      const userByKey: Record<string, string> = {};
      (smRows || []).forEach((s: any) => { userByKey[`${s.library_id}:${s.unique_code}`] = s.student_user_id; });
      const userIds = [...new Set(Object.values(userByKey))];
      const { data: profiles } = userIds.length
        ? await supabase.from('profiles_public').select('user_id, username').in('user_id', userIds)
        : { data: [] as any[] };
      const usernameByUser: Record<string, string> = {};
      (profiles || []).forEach((p: any) => { if (p.username) usernameByUser[p.user_id] = p.username; });
      const memberMap: Record<string, { name: string; username: string | null }> = {};
      members?.forEach(m => {
        const userId = userByKey[`${m.library_id}:${m.unique_code}`];
        memberMap[m.id] = { name: m.name, username: userId ? usernameByUser[userId] || null : null };
      });
      return top20.map(e => ({
        ...e,
        name: memberMap[e.member_id]?.name || 'Student',
        username: memberMap[e.member_id]?.username || null,
      })) as LeaderEntry[];
    },
  });

  const { data: focusBoard, isLoading: focusLoading } = useQuery({
    queryKey: ['focus-leaderboard'],
    queryFn: async () => {
      const { data } = await supabase
        .from('profiles_public')
        .select('user_id, display_name, username, avatar_url, study_sessions')
        .gt('study_sessions', 0)
        .order('study_sessions', { ascending: false })
        .limit(50);
      return ((data || []) as unknown) as FocusEntry[];
    },
  });

  const getRankIcon = (rank: number) => {
    if (rank === 0) return <Crown className="w-6 h-6 text-yellow-500" />;
    if (rank === 1) return <Medal className="w-6 h-6 text-gray-400" />;
    if (rank === 2) return <Medal className="w-6 h-6 text-amber-700" />;
    return <span className="w-6 h-6 flex items-center justify-center text-sm font-bold text-muted-foreground">#{rank + 1}</span>;
  };
  const getRankBg = (rank: number) => {
    if (rank === 0) return 'bg-gradient-to-r from-yellow-500/10 to-yellow-500/5 border-yellow-500/20';
    if (rank === 1) return 'bg-gradient-to-r from-gray-300/10 to-gray-300/5 border-gray-300/20';
    if (rank === 2) return 'bg-gradient-to-r from-amber-700/10 to-amber-700/5 border-amber-700/20';
    return 'border-border';
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6 max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <div>
            <h1 className="text-xl font-bold text-foreground">🏆 Leaderboard</h1>
            <p className="text-sm text-muted-foreground">Compete on attendance & focus</p>
          </div>
        </div>

        <Tabs defaultValue="streak" className="w-full">
          <TabsList className="grid grid-cols-2 w-full">
            <TabsTrigger value="streak" className="gap-1"><Flame className="w-3.5 h-3.5" /> Streak</TabsTrigger>
            <TabsTrigger value="focus" className="gap-1"><Sparkles className="w-3.5 h-3.5" /> Focus 🌹</TabsTrigger>
          </TabsList>

          <TabsContent value="streak" className="mt-4">
            {isLoading ? (
              <div className="space-y-3">
                {[1,2,3,4,5].map(i => (
                  <div key={i} className="p-4 rounded-2xl bg-card border border-border animate-pulse">
                    <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-full bg-muted" />
                      <div className="flex-1"><div className="h-4 bg-muted rounded w-1/3 mb-1" /><div className="h-3 bg-muted rounded w-1/4" /></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : !leaderboard?.length ? (
              <div className="text-center py-16">
                <Trophy className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-muted-foreground">No attendance data yet</p>
                <p className="text-xs text-muted-foreground mt-1">Start attending to appear on the leaderboard!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {leaderboard.map((entry, i) => (
                  <motion.div key={entry.member_id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                    <Card className={`border shadow-xs ${getRankBg(i)}`}>
                      <CardContent className="p-4 flex items-center gap-3">
                        <div className="shrink-0">{getRankIcon(i)}</div>
                        <div className="flex flex-col items-center shrink-0">
                          <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
                            <span className="text-sm font-bold text-accent">{entry.name.charAt(0).toUpperCase()}</span>
                          </div>
                          <UsernameLabel username={entry.username} className="max-w-[60px] mt-0.5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm text-foreground truncate">{entry.name}</p>
                          <p className="text-xs text-muted-foreground">{entry.totalDays} days in 30 days</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Flame className="w-4 h-4 text-orange-500" />
                          <span className="text-lg font-bold text-foreground">{entry.streak}</span>
                        </div>
                        {entry.streak >= 7 && <Badge className="bg-orange-500/10 text-orange-600 border-0 text-[10px]">🔥</Badge>}
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="focus" className="mt-4">
            {focusLoading ? (
              <div className="space-y-3">
                {[1,2,3,4,5].map(i => (
                  <div key={i} className="p-4 rounded-2xl bg-card border border-border animate-pulse h-16" />
                ))}
              </div>
            ) : !focusBoard?.length ? (
              <div className="text-center py-16">
                <span className="text-5xl mb-3 block">🌹</span>
                <p className="text-muted-foreground">No focus sessions yet</p>
                <p className="text-xs text-muted-foreground mt-1">Complete a 2-hour session to bloom here!</p>
                <Button className="mt-4" size="sm" onClick={() => navigate('/student/study-tracker')}>Start a session</Button>
              </div>
            ) : (
              <div className="space-y-3">
                {focusBoard.map((e, i) => (
                  <motion.div key={e.user_id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                    <Card className={`border shadow-xs ${getRankBg(i)}`}>
                      <CardContent className="p-4 flex items-center gap-3">
                        <div className="shrink-0">{getRankIcon(i)}</div>
                        <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center overflow-hidden shrink-0">
                          {e.avatar_url ? (
                            <img src={e.avatar_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-sm font-bold text-accent">{(e.display_name || e.username || '?').charAt(0).toUpperCase()}</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm text-foreground truncate">{e.display_name || e.username || 'Student'}</p>
                          <UsernameLabel username={e.username} />
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-lg">🌹</span>
                          <span className="text-lg font-bold text-foreground">{e.study_sessions}</span>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
      <StudentBottomNav />
    </div>
  );
};

export default Leaderboard;
