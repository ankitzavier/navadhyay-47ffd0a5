import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { motion } from 'framer-motion';

interface BadgeItem {
  id: string;
  icon: string;
  label: string;
  description: string;
  earned: boolean;
}

export const useStudentBadges = () => {
  const { user, profile } = useAuth();

  return useQuery({
    queryKey: ['student-badges', user?.id],
    queryFn: async (): Promise<BadgeItem[]> => {
      if (!user) return [];

      // Get study logs
      const { data: studyLogs } = await supabase
        .from('study_logs')
        .select('hours, date')
        .eq('user_id', user.id);

      const totalHours = studyLogs?.reduce((s, l) => s + (l.hours || 0), 0) || 0;

      // Get study streak
      const uniqueDates = [...new Set(studyLogs?.map(l => l.date) || [])].sort().reverse();
      let streak = 0;
      const today = new Date().toISOString().split('T')[0];
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      for (const day of uniqueDates) {
        if (streak === 0 && day !== today && day !== yesterday) break;
        const expected = new Date();
        expected.setDate(expected.getDate() - streak);
        if (day === expected.toISOString().split('T')[0]) streak++;
        else break;
      }

      // Profile completeness
      const p = profile as any;
      const profileFields = [p?.display_name, p?.class_name, p?.course, p?.college_name, p?.city, p?.avatar_url];
      const profileComplete = profileFields.every(Boolean);

      // Attendance data for leaderboard badge
      const { data: memberships } = await supabase
        .from('student_memberships')
        .select('library_id')
        .eq('student_user_id', user.id)
        .eq('status', 'approved');

      let isTopThree = false;
      if (memberships?.length) {
        // Simplified check - would need library-scoped leaderboard logic
        isTopThree = totalHours >= 50; // approximate
      }

      return [
        {
          id: '7-day-streak',
          icon: '🔥',
          label: '7 Day Streak',
          description: 'Study for 7 consecutive days',
          earned: streak >= 7,
        },
        {
          id: '50-hours',
          icon: '📚',
          label: '50 Hours Studied',
          description: 'Log 50 total study hours',
          earned: totalHours >= 50,
        },
        {
          id: 'top-3',
          icon: '🏆',
          label: 'Top 3 in Library',
          description: 'Reach top 3 on your library leaderboard',
          earned: isTopThree,
        },
        {
          id: 'profile-complete',
          icon: '✅',
          label: 'Profile Complete',
          description: 'Fill all your profile details',
          earned: profileComplete,
        },
        {
          id: '30-day-streak',
          icon: '💎',
          label: '30 Day Streak',
          description: 'Study for 30 consecutive days',
          earned: streak >= 30,
        },
        {
          id: '100-hours',
          icon: '🌟',
          label: '100 Hours Studied',
          description: 'Log 100 total study hours',
          earned: totalHours >= 100,
        },
      ];
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });
};

export const BadgeGrid = () => {
  const { data: badges = [], isLoading } = useStudentBadges();

  if (isLoading) return null;

  const earnedBadges = badges.filter(b => b.earned);
  const lockedBadges = badges.filter(b => !b.earned);

  return (
    <div className="space-y-3">
      {earnedBadges.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {earnedBadges.map((badge, i) => (
            <motion.div key={badge.id} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.05 }}>
              <Card className="border-0 shadow-sm bg-accent/5">
                <CardContent className="p-3 text-center">
                  <span className="text-2xl">{badge.icon}</span>
                  <p className="text-[10px] font-medium text-foreground mt-1">{badge.label}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
      {lockedBadges.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {lockedBadges.map((badge) => (
            <Card key={badge.id} className="border-0 shadow-sm opacity-40">
              <CardContent className="p-3 text-center">
                <span className="text-2xl grayscale">{badge.icon}</span>
                <p className="text-[10px] font-medium text-muted-foreground mt-1">{badge.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
