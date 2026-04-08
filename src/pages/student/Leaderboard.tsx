import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { ArrowLeft, Trophy, Medal, Flame, Crown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import StudentBottomNav from '@/components/StudentBottomNav';
import { motion } from 'framer-motion';

interface LeaderEntry {
  member_id: string;
  name: string;
  streak: number;
  totalDays: number;
}

const Leaderboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: leaderboard, isLoading } = useQuery({
    queryKey: ['leaderboard'],
    queryFn: async () => {
      // Get all attendance logs from last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: logs } = await supabase
        .from('attendance_logs')
        .select('member_id, entry_time')
        .gte('entry_time', thirtyDaysAgo.toISOString())
        .order('entry_time', { ascending: false });

      if (!logs?.length) return [];

      // Group by member
      const memberDays: Record<string, Set<string>> = {};
      logs.forEach(l => {
        const day = new Date(l.entry_time).toISOString().split('T')[0];
        if (!memberDays[l.member_id]) memberDays[l.member_id] = new Set();
        memberDays[l.member_id].add(day);
      });

      // Calculate streak per member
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

      // Sort by streak descending
      entries.sort((a, b) => b.streak - a.streak || b.totalDays - a.totalDays);
      const top20 = entries.slice(0, 20);

      // Get member names
      const memberIds = top20.map(e => e.member_id);
      const { data: members } = await supabase.from('members').select('id, name').in('id', memberIds);
      const nameMap: Record<string, string> = {};
      members?.forEach(m => { nameMap[m.id] = m.name; });

      return top20.map(e => ({
        ...e,
        name: nameMap[e.member_id] || 'Student',
      })) as LeaderEntry[];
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
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold text-foreground">🏆 Leaderboard</h1>
            <p className="text-sm text-muted-foreground">Top students by attendance streak</p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="p-4 rounded-2xl bg-card border border-border animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-muted" />
                  <div className="flex-1">
                    <div className="h-4 bg-muted rounded w-1/3 mb-1" />
                    <div className="h-3 bg-muted rounded w-1/4" />
                  </div>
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
              <motion.div
                key={entry.member_id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <Card className={`border shadow-sm ${getRankBg(i)}`}>
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className="shrink-0">{getRankIcon(i)}</div>
                    <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                      <span className="text-sm font-bold text-accent">{entry.name.charAt(0).toUpperCase()}</span>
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
      </div>
      <StudentBottomNav />
    </div>
  );
};

export default Leaderboard;
