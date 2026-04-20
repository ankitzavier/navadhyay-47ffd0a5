import { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, BookOpen, Building2, Home, User, GraduationCap, PenLine, DoorOpen, Wrench, MessageCircle, Users, StickyNote, CheckCircle2, UserPlus, CalendarCheck, Flame, Lightbulb, Timer, Trophy, Coins, AlertTriangle, BarChart3, Megaphone } from 'lucide-react';
import FloatingChatButton from '@/components/FloatingChatButton';
import OnboardingTour from '@/components/OnboardingTour';
import StudentOnboarding from '@/components/student/StudentOnboarding';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import StudentBottomNav from '@/components/StudentBottomNav';
import NotificationBell from '@/components/NotificationBell';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { usePullToRefresh, triggerHaptic } from '@/hooks/usePullToRefresh';

const categories = [
  { icon: BookOpen, label: 'Libraries', color: 'bg-accent/10 text-accent', path: '/student/search?type=library' },
  { icon: Building2, label: 'Hostels', color: 'bg-green-500/10 text-green-600', path: '/student/search?type=hostel' },
  { icon: Home, label: 'PG / Rooms', color: 'bg-orange-500/10 text-orange-600', path: '/student/search?type=pg' },
  { icon: GraduationCap, label: 'Coaching', color: 'bg-blue-500/10 text-blue-600', path: '/student/search?type=coaching' },
  { icon: PenLine, label: 'Notes & Books', color: 'bg-purple-500/10 text-purple-600', path: '/student/search?type=notes' },
  { icon: CalendarCheck, label: 'Booking', color: 'bg-pink-500/10 text-pink-600', path: '' },
  { icon: UserPlus, label: 'Find Partner', color: 'bg-teal-500/10 text-teal-600', path: '/student/search?type=find_partner' },
];

const sellEarnItems = [
  { icon: GraduationCap, label: 'Home Tuition', color: 'bg-blue-500/10 text-blue-600', type: 'home_tuition' },
  { icon: PenLine, label: 'Notes & Books', color: 'bg-purple-500/10 text-purple-600', type: 'notes_books' },
  { icon: DoorOpen, label: 'Room Rent', color: 'bg-orange-500/10 text-orange-600', type: 'room_rent' },
  { icon: Wrench, label: 'Service', color: 'bg-green-500/10 text-green-600', type: 'service' },
];

const studentTools = [
  { icon: StickyNote, label: 'Notes', color: 'bg-yellow-500/10 text-yellow-600', action: 'notes' },
  { icon: MessageCircle, label: 'Chatbot', color: 'bg-purple-500/10 text-purple-600', action: 'chat' },
  { icon: Timer, label: 'Study Timer', color: 'bg-red-500/10 text-red-600', action: 'timer' },
  { icon: BarChart3, label: 'Study Tracker', color: 'bg-teal-500/10 text-teal-600', action: 'tracker' },
  { icon: Users, label: 'Community', color: 'bg-blue-500/10 text-blue-600', action: 'community' },
];

const dailyQuotes = [
  "📖 \"The expert in anything was once a beginner.\" – Helen Hayes",
  "💡 \"Education is the most powerful weapon which you can use to change the world.\" – Nelson Mandela",
  "🧠 \"The beautiful thing about learning is nobody can take it away from you.\" – B.B. King",
  "🎯 \"Success is the sum of small efforts, repeated day in and day out.\" – Robert Collier",
  "💪 \"Don't let what you cannot do interfere with what you can do.\" – John Wooden",
  "📝 \"The more that you read, the more things you will know.\" – Dr. Seuss",
  "🌙 \"It does not matter how slowly you go as long as you do not stop.\" – Confucius",
  "🍎 \"An investment in knowledge pays the best interest.\" – Benjamin Franklin",
  "⏰ \"The secret of getting ahead is getting started.\" – Mark Twain",
  "🔇 \"Believe you can and you're halfway there.\" – Theodore Roosevelt",
];

const dailyTips = [
  "📖 Break study sessions into 25-minute focused blocks (Pomodoro technique)",
  "💡 Teach what you learn to someone — it's the best way to retain knowledge",
  "🧠 Review notes within 24 hours to move info to long-term memory",
  "🎯 Set 3 specific goals before each study session",
  "💪 Exercise for 20 minutes before studying — it boosts focus by 20%",
  "📝 Write summaries in your own words instead of highlighting text",
  "🌙 Get 7-8 hours of sleep — your brain consolidates memory during sleep",
  "🍎 Stay hydrated and eat brain foods: nuts, berries, dark chocolate",
  "⏰ Study your hardest subject when you're most alert (usually morning)",
  "🔇 Put your phone in another room while studying — out of sight, out of mind",
];

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 5) return { text: 'Good Night', emoji: '🌙' };
  if (hour < 12) return { text: 'Good Morning', emoji: '☀️' };
  if (hour < 17) return { text: 'Good Afternoon', emoji: '🌤️' };
  if (hour < 21) return { text: 'Good Evening', emoji: '🌅' };
  return { text: 'Good Night', emoji: '🌙' };
};

const StudentHome = () => {
  const { profile, user, refreshProfile, activateRole } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showTimer, setShowTimer] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [onboardingForm, setOnboardingForm] = useState({ display_name: '', class_name: '', course: '', college_name: '', city: '', pin_code: '' });
  const [saving, setSaving] = useState(false);
  const [earnCategory, setEarnCategory] = useState('all');

  const handleRefresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['my-memberships-home'] });
    await queryClient.invalidateQueries({ queryKey: ['attendance-streak'] });
    await queryClient.invalidateQueries({ queryKey: ['nearby-libraries'] });
    await queryClient.invalidateQueries({ queryKey: ['earn-apps-home'] });
    triggerHaptic(30);
  }, [queryClient]);

  const { isRefreshing, pullDistance, threshold } = usePullToRefresh(handleRefresh);

  const greeting = useMemo(() => getGreeting(), []);
  const todayTip = useMemo(() => dailyTips[new Date().getDate() % dailyTips.length], []);
  const todayQuote = useMemo(() => dailyQuotes[new Date().getDate() % dailyQuotes.length], []);

  const profileCompletion = useMemo(() => {
    if (!profile) return 0;
    const p = profile as any;
    const fields = [p.display_name, p.class_name, p.course, p.college_name, p.city, p.avatar_url];
    return Math.round((fields.filter(Boolean).length / fields.length) * 100);
  }, [profile]);

  useEffect(() => {
    if (!profile) return;
    const currentProfile = profile as any;
    setOnboardingForm({
      display_name: currentProfile.display_name || '',
      class_name: currentProfile.class_name || '',
      course: currentProfile.course || '',
      college_name: currentProfile.college_name || '',
      city: currentProfile.city || '',
      pin_code: currentProfile.pin_code || '',
    });
  }, [profile]);

  const { data: memberships } = useQuery({
    queryKey: ['my-memberships-home', user?.id],
    queryFn: async () => {
      const { data } = await supabase.from('student_memberships').select('*, libraries(name, address)').eq('student_user_id', user!.id).eq('status', 'approved').limit(3);
      return data || [];
    },
    enabled: !!user,
  });

  const userCity = (profile as any)?.city;
  const { data: nearbyLibraries } = useQuery({
    queryKey: ['nearby-libraries', userCity],
    queryFn: async () => {
      const { data } = await supabase.from('libraries').select('id, name, address, monthly_rate').ilike('address', `%${userCity}%`).limit(3);
      return data || [];
    },
    enabled: !!userCity,
  });

  const { data: streak } = useQuery({
    queryKey: ['attendance-streak', user?.id],
    queryFn: async () => {
      const { data: mships } = await supabase.from('student_memberships').select('library_id, unique_code').eq('student_user_id', user!.id).eq('status', 'approved');
      if (!mships?.length) return { current: 0, total: 0 };
      const thirtyDaysAgo = new Date(); thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const { data: logs } = await supabase.from('attendance_logs').select('entry_time').gte('entry_time', thirtyDaysAgo.toISOString()).order('entry_time', { ascending: false });
      if (!logs?.length) return { current: 0, total: 0 };
      const days = [...new Set(logs.map(l => new Date(l.entry_time).toISOString().split('T')[0]))].sort().reverse();
      let current = 0;
      const today = new Date().toISOString().split('T')[0];
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      for (const day of days) {
        if (current === 0 && day !== today && day !== yesterday) break;
        const expectedDate = new Date(); expectedDate.setDate(expectedDate.getDate() - current);
        if (day === expectedDate.toISOString().split('T')[0]) { current++; } else break;
      }
      return { current, total: days.length };
    },
    enabled: !!user,
  });

  // Earn apps
  const { data: earnApps = [] } = useQuery({
    queryKey: ['earn-apps-home'],
    queryFn: async () => {
      const { data } = await supabase.from('earn_apps').select('*').eq('is_active', true).order('created_at', { ascending: false });
      return data || [];
    },
  });

  // Announcements / broadcasts from library admins
  const { data: announcements = [] } = useQuery({
    queryKey: ['student-announcements', user?.id],
    queryFn: async () => {
      if (!user) return [];
      // Get messages that are broadcasts (prefixed with 📢) sent to this user in last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const { data } = await supabase
        .from('messages')
        .select('id, text, created_at, sender_id, library_id')
        .eq('receiver_id', user.id)
        .like('text', '📢%')
        .gte('created_at', thirtyDaysAgo.toISOString())
        .order('created_at', { ascending: false })
        .limit(5);
      if (!data?.length) return [];
      // Fetch sender profiles and library names
      const senderIds = [...new Set(data.map(m => m.sender_id))];
      const libIds = [...new Set(data.map(m => m.library_id))];
      const [profilesRes, libsRes] = await Promise.all([
        supabase.from('profiles').select('user_id, display_name').in('user_id', senderIds),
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

  const filteredEarnApps = earnCategory === 'all' ? earnApps : earnApps.filter(a => a.category === earnCategory);

  const needsOnboarding = useMemo(() => {
    if (!profile) return false;
    return !(profile as any).onboarding_complete;
  }, [profile]);
  
  // Proper useEffect to trigger onboarding
  useEffect(() => {
    if (needsOnboarding && !showOnboarding) {
      setShowOnboarding(true);
    }
    if (!needsOnboarding && showOnboarding) {
      setShowOnboarding(false);
    }
  }, [needsOnboarding, showOnboarding]);

  const handleSearch = () => { if (search.trim()) navigate(`/student/search?q=${encodeURIComponent(search)}`); };
  const handleToolAction = (action: string) => {
    if (action === 'chat') navigate('/student/chat');
    else if (action === 'notes') navigate('/student/notes');
    else if (action === 'timer') setShowTimer(true);
    else if (action === 'tracker') navigate('/student/study-tracker');
    else toast.info('Coming soon!');
  };
  const handleCategoryClick = (path: string) => { if (!path) { toast.info('Coming soon!'); return; } navigate(path); };

  const saveOnboarding = async () => {
    if (!user) return;
    if (Object.values(onboardingForm).some((value) => !value.trim())) {
      toast.error('Please complete all profile details');
      return;
    }
    setSaving(true);
    const { error } = await supabase.from('profiles').update({
      display_name: onboardingForm.display_name || profile?.display_name,
      class_name: onboardingForm.class_name || null,
      course: onboardingForm.course || null,
      college_name: onboardingForm.college_name || null,
      city: onboardingForm.city || null,
      pin_code: onboardingForm.pin_code || null,
      onboarding_complete: true,
    } as any).eq('user_id', user.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    await refreshProfile();
    setOnboardingStep(1);
    setShowOnboarding(false);
    setShowSuccess(true);
    setTimeout(() => { setShowSuccess(false); }, 2000);
  };

  const switchRole = async () => {
    if (!user) return;
    try {
      await activateRole('admin');
      toast.success('Opening admin dashboard...');
      navigate('/dashboard', { replace: true });
    } catch (err: any) {
      toast.error(err.message || 'Unable to open admin dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {pullDistance > 0 && (
        <div className="flex justify-center pt-2 transition-all" style={{ height: pullDistance }}>
          <div className={`w-8 h-8 rounded-full border-2 border-accent flex items-center justify-center transition-transform ${isRefreshing ? 'animate-spin' : ''}`}
            style={{ transform: `rotate(${pullDistance * 3}deg)`, opacity: Math.min(pullDistance / threshold, 1) }}>
            <span className="text-xs">↻</span>
          </div>
        </div>
      )}
      {!needsOnboarding && <OnboardingTour />}

      {/* Sticky Header */}
      <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-lg border-b border-border px-4 py-3">
        <div className="flex items-center justify-between max-w-5xl mx-auto">
          <div>
            <p className="text-xs text-muted-foreground">{greeting.text} {greeting.emoji}</p>
            <h1 className="text-base font-bold text-foreground">
              {(() => {
                const goals = ((profile as any)?.goals || []) as string[];
                const name = profile?.display_name || 'Student';
                if (goals.length > 0) {
                  const goalLabel: Record<string, string> = {
                    jee: 'JEE', neet: 'NEET', upsc: 'UPSC',
                    bank: 'Bank/SSC', boards: 'Board', study: 'study',
                  };
                  const g = goalLabel[goals[0]] || 'study';
                  return <>Ready for your {g} grind, {name}? 🎯</>;
                }
                return <>{name} 👋</>;
              })()}
            </h1>
          </div>
          <div className="flex items-center gap-1">
            <div className="hidden md:flex items-center gap-1 mr-4">
              {[
                { label: 'Home', path: '/student/home' },
                { label: 'Discover', path: '/student/search' },
                { label: 'My Library', path: '/student/my-library' },
                { label: 'More', path: '/student/more' },
              ].map(item => (
                <button key={item.path} onClick={() => navigate(item.path)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                  {item.label}
                </button>
              ))}
            </div>
            <NotificationBell />
            <button onClick={() => navigate('/student/chat-hub')} className="p-2 rounded-xl hover:bg-muted transition-colors">
              <MessageCircle className="w-5 h-5 text-muted-foreground" />
            </button>
            <button onClick={() => navigate('/student/profile')} className="p-2 rounded-xl hover:bg-muted transition-colors">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="" className="w-8 h-8 rounded-full object-cover" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center"><User className="w-4 h-4 text-accent" /></div>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Profile Completion */}
      {profileCompletion < 100 && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="px-4 mt-3 max-w-5xl mx-auto">
          <Card className="border-0 shadow-sm cursor-pointer" onClick={() => navigate('/student/profile')}>
            <CardContent className="p-3 flex items-center gap-3">
              <div className="relative w-10 h-10 shrink-0">
                <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
                  <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="hsl(var(--muted))" strokeWidth="3" />
                  <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="hsl(var(--accent))" strokeWidth="3"
                    strokeDasharray={`${profileCompletion}, 100`} strokeLinecap="round" />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-accent">{profileCompletion}%</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-foreground">Complete your profile</p>
                <p className="text-[10px] text-muted-foreground">Add details for personalized recommendations</p>
              </div>
              <span className="text-xs text-accent font-medium shrink-0">Edit →</span>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Daily Quote & Tip */}
      <div className="px-4 mt-3 max-w-5xl mx-auto space-y-2">
        <Card className="border-0 shadow-sm bg-gradient-to-r from-accent/5 to-accent/10">
          <CardContent className="p-3 flex items-start gap-2.5">
            <Flame className="w-4 h-4 text-warning shrink-0 mt-0.5" />
            <p className="text-xs text-foreground leading-relaxed italic">{todayQuote}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-accent/5">
          <CardContent className="p-3 flex items-start gap-2.5">
            <Lightbulb className="w-4 h-4 text-accent shrink-0 mt-0.5" />
            <p className="text-xs text-foreground leading-relaxed">{todayTip}</p>
          </CardContent>
        </Card>
      </div>

      {/* Announcements */}
      {announcements.length > 0 && (
        <div className="px-4 mt-4 max-w-5xl mx-auto">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Megaphone className="w-3.5 h-3.5" /> My Hub
            </h2>
            <Badge variant="secondary" className="text-[10px]">{announcements.length} new</Badge>
          </div>
          <div className="space-y-2">
            {announcements.map((a: any, i: number) => (
              <motion.div key={a.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                <Card className="border-0 shadow-sm">
                  <CardContent className="p-3">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0 mt-0.5">
                        <Megaphone className="w-4 h-4 text-accent" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-semibold text-foreground">{a.libraryName}</span>
                          <span className="text-[10px] text-muted-foreground">
                            {new Date(a.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                          </span>
                        </div>
                        <p className="text-xs text-foreground leading-relaxed">{a.text.replace('📢 ', '')}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Main content — 2-column on desktop */}
      <div className="max-w-5xl mx-auto px-4 md:grid md:grid-cols-5 md:gap-6 mt-4">
        {/* Left column */}
        <div className="md:col-span-3 space-y-5">
          {/* Find Your Need */}
          <div>
            <h2 className="text-sm font-semibold text-foreground mb-2">Find Your Need</h2>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search libraries, hostels, coaching..." value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="pl-10 h-12 bg-muted/50 border-0 rounded-xl" />
            </div>
          </div>

          {/* Browse */}
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Browse</h2>
            <ScrollArea className="w-full whitespace-nowrap md:overflow-visible">
              <div className="flex gap-3 pb-2 md:flex-wrap">
                {categories.map(({ icon: Icon, label, color, path }, i) => (
                  <motion.button key={label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                    onClick={() => handleCategoryClick(path)}
                    className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-card border border-border hover:shadow-md transition-all active:scale-95 min-w-[76px]">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}><Icon className="w-5 h-5" /></div>
                    <span className="text-[11px] font-medium text-foreground whitespace-nowrap">{label}</span>
                  </motion.button>
                ))}
              </div>
              <ScrollBar orientation="horizontal" className="md:hidden" />
            </ScrollArea>
          </div>

          {/* Sell & Earn */}
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">💰 Sell & Earn</h2>
            <div className="grid grid-cols-4 gap-3">
              {sellEarnItems.map(({ icon: Icon, label, color, type }, i) => (
                <motion.button key={type} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                  onClick={() => navigate(`/student/create-listing?type=${type}`)}
                  className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-card border border-border hover:shadow-md transition-all active:scale-95">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}><Icon className="w-5 h-5" /></div>
                  <span className="text-[11px] font-medium text-foreground text-center leading-tight">{label}</span>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Nearby Libraries */}
          {nearbyLibraries && nearbyLibraries.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">📍 Near You</h2>
                <button onClick={() => navigate('/student/search?type=library')} className="text-xs text-accent font-medium">See All →</button>
              </div>
              <div className="space-y-2">
                {nearbyLibraries.map((lib: any, i: number) => (
                  <motion.div key={lib.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                    className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border cursor-pointer hover:shadow-sm transition-shadow"
                    onClick={() => navigate(`/student/library/${lib.id}`)}>
                    <div className="w-9 h-9 rounded-lg bg-accent/10 flex items-center justify-center shrink-0"><BookOpen className="w-4 h-4 text-accent" /></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{lib.name}</p>
                      <p className="text-[11px] text-muted-foreground truncate">{lib.address}</p>
                    </div>
                    {lib.monthly_rate && <span className="text-xs font-semibold text-accent shrink-0">₹{lib.monthly_rate}/mo</span>}
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* Your Libraries */}
          {memberships && memberships.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Your Libraries</h2>
                <button onClick={() => navigate('/student/my-library')} className="text-xs text-accent font-medium">View All</button>
              </div>
              <div className="space-y-3">
                {memberships.map((m: any, i: number) => (
                  <motion.div key={m.id} initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
                    <Card className="border-0 shadow-sm cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/scanner')}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center"><BookOpen className="w-5 h-5 text-accent" /></div>
                            <div>
                              <p className="font-semibold text-sm text-foreground">{m.libraries?.name}</p>
                              <p className="text-xs text-muted-foreground">{m.libraries?.address || 'Library'}</p>
                            </div>
                          </div>
                          <Badge className="bg-success/10 text-success border-0 text-[10px]">Active</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="md:col-span-2 space-y-5 mt-5 md:mt-0">
          {/* Attendance Streak */}
          {streak && (streak.current > 0 || streak.total > 0) && (
            <Card className="border-0 shadow-sm bg-gradient-to-r from-warning/10 to-warning/5">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-warning/20 flex items-center justify-center"><Flame className="w-7 h-7 text-warning" /></div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-2xl font-bold text-foreground">{streak.current}</p>
                    <p className="text-sm text-muted-foreground">day streak 🔥</p>
                  </div>
                  <p className="text-xs text-muted-foreground">{streak.total} days in last 30 days</p>
                </div>
                {streak.current >= 7 && <Badge className="bg-warning text-warning-foreground border-0">🏆 On Fire!</Badge>}
                {streak.current >= 3 && streak.current < 7 && <Badge className="bg-warning/80 text-warning-foreground border-0">⚡ Going!</Badge>}
              </CardContent>
            </Card>
          )}

          {/* Your Level */}
          {streak && streak.total > 0 && (() => {
            const levels = [
              { level: 1, days: 1, label: 'Beginner', icon: '🌱' },
              { level: 2, days: 5, label: 'Regular', icon: '🌿' },
              { level: 3, days: 10, label: 'Consistent', icon: '🌳' },
              { level: 4, days: 20, label: 'Dedicated', icon: '⭐' },
              { level: 5, days: 35, label: 'Scholar', icon: '💎' },
              { level: 6, days: 50, label: 'Champion', icon: '🏅' },
              { level: 7, days: 75, label: 'Master', icon: '👑' },
              { level: 8, days: 100, label: 'Legend', icon: '🔥' },
              { level: 9, days: 150, label: 'Elite', icon: '💫' },
              { level: 10, days: 200, label: 'God Mode', icon: '🏆' },
            ];
            const currentLevel = levels.reduce((acc, l) => streak.total >= l.days ? l : acc, levels[0]);
            const nextLevel = levels.find(l => l.days > streak.total);
            const progress = nextLevel ? ((streak.total - currentLevel.days) / (nextLevel.days - currentLevel.days)) * 100 : 100;
            return (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">🎮 Your Level</h2>
                  <button onClick={() => navigate('/student/leaderboard')} className="text-xs text-accent font-medium flex items-center gap-1"><Trophy className="w-3 h-3" /> Leaderboard</button>
                </div>
                <Card className="border-0 shadow-sm">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center text-2xl">{currentLevel.icon}</div>
                      <div>
                        <p className="font-bold text-foreground">Level {currentLevel.level} — {currentLevel.label}</p>
                        <p className="text-xs text-muted-foreground">{streak.total} total attendance days</p>
                      </div>
                    </div>
                    {nextLevel && (
                      <div>
                        <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
                          <span>Lv {currentLevel.level}</span>
                          <span>{nextLevel.days - streak.total} days to Lv {nextLevel.level}</span>
                        </div>
                        <Progress value={progress} className="h-2" />
                      </div>
                    )}
                    {!nextLevel && <Badge className="bg-accent/10 text-accent border-0 text-xs">🎉 MAX LEVEL!</Badge>}
                  </CardContent>
                </Card>
              </div>
            );
          })()}

          {/* Study Tools */}
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">🛠 Study Tools</h2>
            <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar md:flex-wrap">
              {studentTools.map(({ icon: Icon, label, color, action }, i) => (
                <motion.button key={label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                  onClick={() => handleToolAction(action)}
                  className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-card border border-border hover:shadow-md transition-all active:scale-95 min-w-[80px]">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}><Icon className="w-5 h-5" /></div>
                  <span className="text-[11px] font-medium text-foreground">{label}</span>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Earning Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">💰 Earning</h2>
              <button onClick={() => navigate('/student/earn')} className="text-xs text-accent font-medium">View All →</button>
            </div>
            <div className="flex gap-2 mb-3">
              {['all', 'browser', 'apk', '18+'].map(cat => (
                <button key={cat} onClick={() => setEarnCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${earnCategory === cat ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'}`}>
                  {cat === 'all' ? 'All' : cat === '18+' ? '18+' : cat.charAt(0).toUpperCase() + cat.slice(1)}
                </button>
              ))}
            </div>
            {earnCategory === '18+' && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-destructive/10 mb-3">
                <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />
                <p className="text-[10px] text-destructive">⚠️ 18+ apps — play at your own risk</p>
              </div>
            )}
            <div className="space-y-2">
              {filteredEarnApps.slice(0, 4).map((app, i) => (
                <motion.div key={app.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                  className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border cursor-pointer hover:shadow-sm transition-shadow"
                  onClick={() => app.play_store_link && window.open(app.play_store_link, '_blank')}>
                  <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center overflow-hidden shrink-0">
                    {app.logo_url ? <img src={app.logo_url} className="w-10 h-10 object-cover rounded-lg" alt="" /> : <Coins className="w-5 h-5 text-accent" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{app.name}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{app.description || 'Earn money online'}</p>
                  </div>
                  <Badge variant="secondary" className="text-[9px] shrink-0">{app.category}</Badge>
                </motion.div>
              ))}
              {filteredEarnApps.length === 0 && (
                <p className="text-center text-xs text-muted-foreground py-4">No apps in this category yet</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="h-4" />
      <StudyTimerDialog open={showTimer} onOpenChange={setShowTimer} />

      {/* Multi-step Onboarding Dialog */}
      <Dialog open={showOnboarding} onOpenChange={setShowOnboarding}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {onboardingStep === 1 ? '👋 Welcome! Tell us about yourself' : onboardingStep === 2 ? '🎓 Your Education' : '📍 Your Location'}
            </DialogTitle>
          </DialogHeader>
          <div className="flex gap-1 mb-2">
            {[1, 2, 3].map(s => (
              <div key={s} className={`h-1.5 flex-1 rounded-full transition-all ${s <= onboardingStep ? 'bg-accent' : 'bg-muted'}`} />
            ))}
          </div>
          <p className="text-[10px] text-muted-foreground mb-2">Step {onboardingStep} of 3</p>

          {onboardingStep === 1 && (
            <div className="space-y-3">
              <div><Label>Display Name</Label><Input placeholder="Your name" value={onboardingForm.display_name} onChange={e => setOnboardingForm({ ...onboardingForm, display_name: e.target.value })} className="mt-1" /></div>
              <Button className="w-full" onClick={() => setOnboardingStep(2)}>Next →</Button>
            </div>
          )}
          {onboardingStep === 2 && (
            <div className="space-y-3">
              <div><Label>Class / Category</Label><Input placeholder="e.g., 12th, B.Tech 3rd Year" value={onboardingForm.class_name} onChange={e => setOnboardingForm({ ...onboardingForm, class_name: e.target.value })} className="mt-1" /></div>
              <div><Label>Course</Label><Input placeholder="e.g., Science, CSE, UPSC" value={onboardingForm.course} onChange={e => setOnboardingForm({ ...onboardingForm, course: e.target.value })} className="mt-1" /></div>
              <div><Label>College / School</Label><Input placeholder="Your institution" value={onboardingForm.college_name} onChange={e => setOnboardingForm({ ...onboardingForm, college_name: e.target.value })} className="mt-1" /></div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setOnboardingStep(1)}>← Back</Button>
                <Button className="flex-1" onClick={() => setOnboardingStep(3)}>Next →</Button>
              </div>
            </div>
          )}
          {onboardingStep === 3 && (
            <div className="space-y-3">
              <div><Label>City</Label><Input placeholder="Your city" value={onboardingForm.city} onChange={e => setOnboardingForm({ ...onboardingForm, city: e.target.value })} className="mt-1" /></div>
              <div><Label>Pin Code</Label><Input placeholder="e.g., 110001" value={onboardingForm.pin_code} onChange={e => setOnboardingForm({ ...onboardingForm, pin_code: e.target.value })} className="mt-1" /></div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setOnboardingStep(2)}>← Back</Button>
                <Button className="flex-1" onClick={saveOnboarding} disabled={saving}>{saving ? 'Saving...' : 'Complete ✓'}</Button>
              </div>
            </div>
          )}
          <button onClick={switchRole} className="text-[10px] text-muted-foreground hover:text-accent transition-colors text-center w-full mt-1">
            Wrong account type? Switch to Admin
          </button>
        </DialogContent>
      </Dialog>

      {/* Success */}
      <Dialog open={showSuccess} onOpenChange={setShowSuccess}>
        <DialogContent className="max-w-xs text-center">
          <div className="flex flex-col items-center gap-3 py-4">
            <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center"><CheckCircle2 className="w-8 h-8 text-success" /></div>
            <h2 className="text-lg font-bold text-foreground">Profile Completed!</h2>
            <p className="text-sm text-muted-foreground">Your profile has been set up successfully</p>
          </div>
        </DialogContent>
      </Dialog>

      <StudentBottomNav />
    </div>
  );
};

// Pomodoro Study Timer Component
const StudyTimerDialog = ({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) => {
  const [timeLeft, setTimeLeft] = useState(45 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [sessions, setSessions] = useState(0);

  useState(() => {
    if (!open) return;
    let interval: ReturnType<typeof setInterval>;
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft(t => t - 1), 1000);
    } else if (timeLeft === 0) {
      if (isBreak) {
        setIsBreak(false);
        setTimeLeft(45 * 60);
        toast.success('Break over! Time to study 📖');
        triggerHaptic([100, 50, 100]);
      } else {
        setIsBreak(true);
        setTimeLeft(5 * 60);
        setSessions(s => s + 1);
        toast.success('Great work! Take a 5-minute break ☕');
        triggerHaptic([200, 100, 200, 100, 200]);
      }
      setIsRunning(false);
    }
    return () => clearInterval(interval);
  });

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const totalTime = isBreak ? 5 * 60 : 45 * 60;
  const progress = ((totalTime - timeLeft) / totalTime) * 100;
  const plantScale = 0.3 + (progress / 100) * 0.7;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xs">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>{isBreak ? '☕ Break Time' : '📖 Study Timer'}</span>
            <Badge variant="secondary" className="text-[10px]">Session #{sessions + 1}</Badge>
          </DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center gap-4 py-4">
          <div className="relative w-40 h-40">
            <svg className="w-40 h-40 -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="54" fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
              <circle cx="60" cy="60" r="54" fill="none" stroke={isBreak ? 'hsl(var(--success))' : 'hsl(var(--accent))'} strokeWidth="8"
                strokeDasharray={`${(progress / 100) * 339.292} 339.292`} strokeLinecap="round" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold font-mono text-foreground">{String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}</span>
              <span className="text-xs text-muted-foreground mt-1">{isBreak ? 'break' : 'focus'}</span>
            </div>
          </div>
          <div className="text-3xl transition-transform duration-1000" style={{ transform: `scale(${plantScale})` }}>
            {progress < 25 ? '🌱' : progress < 50 ? '🌿' : progress < 75 ? '🌳' : '🌸'}
          </div>
          <p className="text-[10px] text-muted-foreground">45 min focus • 5 min break</p>
          <div className="flex gap-3">
            <Button onClick={() => setIsRunning(!isRunning)} variant={isRunning ? 'outline' : 'default'} className="w-24">{isRunning ? 'Pause' : 'Start'}</Button>
            <Button variant="ghost" onClick={() => { setTimeLeft(45 * 60); setIsRunning(false); setIsBreak(false); }}>Reset</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default StudentHome;
