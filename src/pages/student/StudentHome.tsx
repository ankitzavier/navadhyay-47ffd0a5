import { useMemo, useCallback, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import StudentBottomNav from '@/components/StudentBottomNav';
import StudentDesktopShell from '@/components/student/StudentDesktopShell';
import StudentHomeFocus from '@/components/student/StudentHomeFocus';
import StudentOnboarding from '@/components/student/StudentOnboarding';
import OnboardingTour from '@/components/OnboardingTour';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { usePullToRefresh, triggerHaptic } from '@/hooks/usePullToRefresh';
import '@fontsource/space-grotesk/600.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/700.css';

const dailyQuotes = [
  'The expert in anything was once a beginner. — Helen Hayes',
  'Education is the most powerful weapon which you can use to change the world. — Nelson Mandela',
  'The beautiful thing about learning is nobody can take it away from you. — B.B King',
  'Success is the sum of small efforts, repeated day in and day out. — Robert Collier',
];
const dailyTips = [
  'Break study sessions into 25-minute focused blocks.',
  'Teach what you learn to someone to retain it longer.',
  'Review notes within 24 hours to strengthen your memory.',
  'Set three specific goals before each study session.',
];
const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 5) return 'Good night';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Good night';
};

export default function StudentHome() {
  const { profile, user } = useAuth();
  const queryClient = useQueryClient();
  const [showSuccess, setShowSuccess] = useState(false);
  const handleRefresh = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['my-memberships-home'] }),
      queryClient.invalidateQueries({ queryKey: ['attendance-streak'] }),
      queryClient.invalidateQueries({ queryKey: ['nearby-libraries'] }),
      queryClient.invalidateQueries({ queryKey: ['student-announcements'] }),
      queryClient.invalidateQueries({ queryKey: ['home-accommodation'] }),
    ]);
    triggerHaptic(30);
  }, [queryClient]);
  const { isRefreshing, pullDistance, threshold } = usePullToRefresh(handleRefresh);
  const today = new Date().getDate();
  const userCity = profile?.city;
  const { data: accommodations = [], isLoading: placesLoading, isError: placesError } = useQuery({
    queryKey: ['home-accommodation', userCity],
    enabled: !!user,
    queryFn: async () => {
      const columns = 'id, name, city, rent, images';
      let hostels = supabase.from('hostels').select(columns).eq('is_active', true).order('created_at', { ascending: false }).limit(3);
      let pgs = supabase.from('pgs').select(columns).eq('is_active', true).order('created_at', { ascending: false }).limit(3);
      if (userCity) { hostels = hostels.ilike('city', userCity); pgs = pgs.ilike('city', userCity); }
      const [h, p] = await Promise.all([hostels, pgs]);
      if (h.error) throw h.error;
      if (p.error) throw p.error;
      return [...(h.data || []).map(place => ({ ...place, kind: 'hostel' as const })), ...(p.data || []).map(place => ({ ...place, kind: 'pg' as const }))];
    },
  });
  const needsOnboarding = Boolean(profile && !profile.onboarding_complete);

  const { data: memberships } = useQuery({
    queryKey: ['my-memberships-home', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase.from('student_memberships').select('id, libraries(name, address)').eq('student_user_id', user.id).eq('status', 'approved').limit(3);
      return data || [];
    },
    enabled: !!user,
  });
  const { data: nearbyLibraries } = useQuery({
    queryKey: ['nearby-libraries', userCity],
    queryFn: async () => {
      if (!userCity) return [];
      const { data } = await supabase.from('libraries').select('id, name, address, monthly_rate').eq('approval_status', 'approved').ilike('address', `%${userCity}%`).limit(3);
      return data || [];
    },
    enabled: !!userCity,
  });
  const { data: streak } = useQuery({
    queryKey: ['attendance-streak', user?.id],
    queryFn: async () => {
      if (!user) return { current: 0, total: 0 };
      const { data: mships } = await supabase.from('student_memberships').select('library_id').eq('student_user_id', user.id).eq('status', 'approved');
      if (!mships?.length) return { current: 0, total: 0 };
      const thirtyDaysAgo = new Date(); thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const { data: logs } = await supabase.from('attendance_logs').select('entry_time').gte('entry_time', thirtyDaysAgo.toISOString()).order('entry_time', { ascending: false });
      if (!logs?.length) return { current: 0, total: 0 };
      const days = [...new Set(logs.map(l => new Date(l.entry_time).toISOString().split('T')[0]))].sort().reverse();
      let current = 0;
      for (const day of days) {
        const expectedDate = new Date(); expectedDate.setDate(expectedDate.getDate() - current);
        if (day === expectedDate.toISOString().split('T')[0]) current++;
        else if (current === 0 && day === new Date(Date.now() - 86400000).toISOString().split('T')[0]) current++;
        else break;
      }
      return { current, total: days.length };
    },
    enabled: !!user,
  });
  const { data: announcements = [] } = useQuery({
    queryKey: ['student-announcements', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const thirtyDaysAgo = new Date(); thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const { data } = await supabase.from('messages').select('id, text, created_at, sender_id, library_id')
        .eq('receiver_id', user.id).like('text', '📢%').gte('created_at', thirtyDaysAgo.toISOString())
        .order('created_at', { ascending: false }).limit(5);
      if (!data?.length) return [];
      const senderIds = [...new Set(data.map(m => m.sender_id))];
      const libIds = [...new Set(data.map(m => m.library_id))];
      const [profilesRes, libsRes] = await Promise.all([
        supabase.from('profiles_public').select('user_id, display_name').in('user_id', senderIds),
        supabase.from('libraries').select('id, name').in('id', libIds),
      ]);
      return data.map(m => ({
        ...m,
        senderName: profilesRes.data?.find(p => p.user_id === m.sender_id)?.display_name || 'Admin',
        libraryName: libsRes.data?.find(l => l.id === m.library_id)?.name || 'Library',
      }));
    },
    enabled: !!user,
  });
  const goal = useMemo(() => {
    const first = profile?.goals?.[0];
    if (!first) return undefined;
    return ({ jee: 'JEE', neet: 'NEET', upsc: 'UPSC', bank: 'Bank/SSC', boards: 'Board', study: 'study' } as Record<string, string>)[first] || 'study';
  }, [profile?.goals]);

  return <StudentDesktopShell homeDesign>
    {pullDistance > 0 && <div className="flex justify-center transition-all" style={{ height: pullDistance }}><span className={`text-student-blue ${isRefreshing ? 'animate-spin' : ''}`} style={{ opacity: Math.min(pullDistance / threshold, 1) }}>↻</span></div>}
    {!needsOnboarding && <OnboardingTour />}
    <StudentHomeFocus
      name={profile?.display_name || 'Student'} goal={goal} greeting={getGreeting()}
      quote={dailyQuotes[today % dailyQuotes.length]} tip={dailyTips[today % dailyTips.length]}
      announcements={announcements} nearbyLibraries={nearbyLibraries} memberships={memberships}
      streak={streak} avatarUrl={profile?.avatar_url || undefined}
      accommodations={accommodations} placesLoading={placesLoading} placesError={placesError}
    />
    <StudentOnboarding open={needsOnboarding} onComplete={() => { setShowSuccess(true); setTimeout(() => setShowSuccess(false), 1800); }} />
    <Dialog open={showSuccess} onOpenChange={setShowSuccess}>
      <DialogContent className="max-w-xs text-center"><div className="flex flex-col items-center gap-3 py-4">
        <CheckCircle2 className="h-12 w-12 text-success" />
        <h2 className="text-lg font-bold">You're all set!</h2>
        <p className="text-sm text-muted-foreground">Let's find you a great study spot.</p>
      </div></DialogContent>
    </Dialog>
    <StudentBottomNav />
  </StudentDesktopShell>;
}
