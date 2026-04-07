import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, BookOpen, Building2, Home, User, GraduationCap, PenLine, DoorOpen, Wrench, MessageCircle, Users, StickyNote, CheckCircle2, Lock, UserPlus, CalendarCheck, Flame } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import StudentBottomNav from '@/components/StudentBottomNav';
import NotificationBell from '@/components/NotificationBell';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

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
  { icon: Users, label: 'Community', color: 'bg-blue-500/10 text-blue-600', action: 'community' },
];

const StudentHome = () => {
  const { profile, user } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [onboardingForm, setOnboardingForm] = useState({ display_name: '', class_name: '', course: '', college_name: '', city: '' });
  const [saving, setSaving] = useState(false);

  const { data: memberships } = useQuery({
    queryKey: ['my-memberships-home', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('student_memberships')
        .select('*, libraries(name, address)')
        .eq('student_user_id', user!.id)
        .eq('status', 'approved')
        .limit(3);
      return data || [];
    },
    enabled: !!user,
  });

  // Attendance streak calculation
  const { data: streak } = useQuery({
    queryKey: ['attendance-streak', user?.id],
    queryFn: async () => {
      // Get memberships to find member_ids
      const { data: mships } = await supabase.from('student_memberships').select('library_id, unique_code').eq('student_user_id', user!.id).eq('status', 'approved');
      if (!mships?.length) return { current: 0, total: 0 };
      
      // Get all attendance logs for last 30 days
      const thirtyDaysAgo = new Date(); thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const { data: logs } = await supabase.from('attendance_logs').select('entry_time').gte('entry_time', thirtyDaysAgo.toISOString()).order('entry_time', { ascending: false });
      if (!logs?.length) return { current: 0, total: 0 };
      
      // Get unique days
      const days = [...new Set(logs.map(l => new Date(l.entry_time).toISOString().split('T')[0]))].sort().reverse();
      const total = days.length;
      
      // Calculate current streak
      let current = 0;
      const today = new Date().toISOString().split('T')[0];
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      
      for (const day of days) {
        if (current === 0 && day !== today && day !== yesterday) break;
        const expectedDate = new Date();
        expectedDate.setDate(expectedDate.getDate() - current);
        if (day === expectedDate.toISOString().split('T')[0]) { current++; } else break;
      }
      
      return { current, total };
    },
    enabled: !!user,
  });

  const needsOnboarding = profile && !(profile as any).class_name && !(profile as any).course && !(profile as any).college_name;
  useState(() => {
    if (needsOnboarding) setShowOnboarding(true);
  });

  const handleSearch = () => {
    if (search.trim()) navigate(`/student/search?q=${encodeURIComponent(search)}`);
  };

  const handleToolAction = (action: string) => {
    if (action === 'chat') navigate('/student/chat');
    else if (action === 'notes') navigate('/student/notes');
    else toast.info('Coming soon!');
  };

  const handleCategoryClick = (path: string) => {
    if (!path) { toast.info('Coming soon!'); return; }
    navigate(path);
  };

  const saveOnboarding = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from('profiles').update({
      display_name: onboardingForm.display_name || profile?.display_name,
      class_name: onboardingForm.class_name || null,
      course: onboardingForm.course || null,
      college_name: onboardingForm.college_name || null,
      city: onboardingForm.city || null,
    }).eq('user_id', user.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    setShowOnboarding(false);
    setShowSuccess(true);
    setTimeout(() => {
      setShowSuccess(false);
      window.location.reload();
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Sticky Header */}
      <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-lg border-b border-border px-4 py-3">
        <div className="flex items-center justify-between max-w-lg mx-auto">
          <div>
            <p className="text-xs text-muted-foreground">Welcome back,</p>
            <h1 className="text-base font-bold text-foreground">{profile?.display_name || 'Student'} 👋</h1>
          </div>
          <div className="flex items-center gap-1">
            <NotificationBell />
            <button onClick={() => navigate('/student/profile')} className="p-2 rounded-xl hover:bg-muted transition-colors">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="" className="w-8 h-8 rounded-full object-cover" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center">
                  <User className="w-4 h-4 text-accent" />
                </div>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Find Your Need */}
      <div className="px-4 mt-4 max-w-lg mx-auto">
        <h2 className="text-sm font-semibold text-foreground mb-2">Find Your Need</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search libraries, hostels, coaching..." value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            className="pl-10 h-12 bg-muted/50 border-0 rounded-xl" />
        </div>
      </div>

      {/* Browse - Horizontal Scroll */}
      <div className="px-4 mt-5 max-w-lg mx-auto">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Browse</h2>
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex gap-3 pb-2">
            {categories.map(({ icon: Icon, label, color, path }, i) => (
              <motion.button key={label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                onClick={() => handleCategoryClick(path)}
                className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-card border border-border hover:shadow-md transition-all active:scale-95 min-w-[76px]">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}><Icon className="w-5 h-5" /></div>
                <span className="text-[11px] font-medium text-foreground whitespace-nowrap">{label}</span>
              </motion.button>
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {/* Sell & Earn */}
      <div className="px-4 mt-5 max-w-lg mx-auto">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">💰 Sell & Earn</h2>
        <div className="grid grid-cols-4 gap-3">
          {sellEarnItems.map(({ icon: Icon, label, color, type }, i) => (
            <motion.button key={type} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              onClick={() => navigate(`/student/create-listing?type=${type}`)}
              className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-card border border-border hover:shadow-md transition-all active:scale-95">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}><Icon className="w-5 h-5" /></div>
              <span className="text-[11px] font-medium text-foreground text-center leading-tight">{label}</span>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Your Libraries */}
      {memberships && memberships.length > 0 && (
        <div className="px-4 mt-6 max-w-lg mx-auto">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Your Libraries</h2>
            <button onClick={() => navigate('/student/my-library')} className="text-xs text-accent font-medium">View All</button>
          </div>
          <div className="space-y-3">
            {memberships.map((m: any, i: number) => (
              <motion.div key={m.id} initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                <Card className="border-0 shadow-sm cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/scanner')}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                          <BookOpen className="w-5 h-5 text-accent" />
                        </div>
                        <div>
                          <p className="font-semibold text-sm text-foreground">{m.libraries?.name}</p>
                          <p className="text-xs text-muted-foreground">{m.libraries?.address || 'Library'}</p>
                        </div>
                      </div>
                      <Badge className="bg-green-500/10 text-green-600 border-0 text-[10px]">Active</Badge>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Attendance Streak */}
      {streak && (streak.current > 0 || streak.total > 0) && (
        <div className="px-4 mt-5 max-w-lg mx-auto">
          <Card className="border-0 shadow-sm bg-gradient-to-r from-orange-500/10 to-yellow-500/10">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-orange-500/20 flex items-center justify-center">
                <Flame className="w-7 h-7 text-orange-500" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-2xl font-bold text-foreground">{streak.current}</p>
                  <p className="text-sm text-muted-foreground">day streak 🔥</p>
                </div>
                <p className="text-xs text-muted-foreground">{streak.total} days in last 30 days</p>
              </div>
              {streak.current >= 7 && <Badge className="bg-orange-500 text-white border-0">🏆 On Fire!</Badge>}
              {streak.current >= 3 && streak.current < 7 && <Badge className="bg-yellow-500 text-white border-0">⚡ Going!</Badge>}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Study Tools */}
      <div className="px-4 mt-6 max-w-lg mx-auto">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">🛠 Study Tools</h2>
        <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
          {studentTools.map(({ icon: Icon, label, color, action }, i) => (
            <motion.button key={label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              onClick={() => handleToolAction(action)}
              className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-card border border-border hover:shadow-md transition-all active:scale-95 min-w-[80px]">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}><Icon className="w-5 h-5" /></div>
              <span className="text-[11px] font-medium text-foreground">{label}</span>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Earn by Doing Small Tasks - Coming Soon */}
      <div className="px-4 mt-5 mb-4 max-w-lg mx-auto">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">💸 Earn by Doing Small Tasks</h2>
        <Card className="border border-dashed border-border shadow-none">
          <CardContent className="p-6 flex flex-col items-center gap-3 text-center">
            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
              <Lock className="w-7 h-7 text-muted-foreground" />
            </div>
            <div>
              <p className="font-semibold text-sm text-foreground">Coming Soon!</p>
              <p className="text-xs text-muted-foreground mt-1">Earn money by completing tasks — launching soon!</p>
            </div>
            <Badge variant="secondary" className="text-[10px]">🚀 Stay tuned</Badge>
          </CardContent>
        </Card>
      </div>

      {/* Onboarding Dialog */}
      <Dialog open={showOnboarding} onOpenChange={setShowOnboarding}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Complete Your Profile</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground mb-3">Help us personalize your experience</p>
          <div className="space-y-3">
            <div><Label>Display Name</Label><Input placeholder="Your name" value={onboardingForm.display_name} onChange={e => setOnboardingForm({ ...onboardingForm, display_name: e.target.value })} className="mt-1" /></div>
            <div><Label>Class</Label><Input placeholder="e.g., 12th, B.Tech 3rd Year" value={onboardingForm.class_name} onChange={e => setOnboardingForm({ ...onboardingForm, class_name: e.target.value })} className="mt-1" /></div>
            <div><Label>Course</Label><Input placeholder="e.g., Science, CSE, UPSC" value={onboardingForm.course} onChange={e => setOnboardingForm({ ...onboardingForm, course: e.target.value })} className="mt-1" /></div>
            <div><Label>College / School</Label><Input placeholder="Your institution name" value={onboardingForm.college_name} onChange={e => setOnboardingForm({ ...onboardingForm, college_name: e.target.value })} className="mt-1" /></div>
            <div><Label>City</Label><Input placeholder="Your city" value={onboardingForm.city} onChange={e => setOnboardingForm({ ...onboardingForm, city: e.target.value })} className="mt-1" /></div>
            <Button className="w-full" onClick={saveOnboarding} disabled={saving}>{saving ? 'Saving...' : 'Save & Continue'}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Profile Completed Success Dialog */}
      <Dialog open={showSuccess} onOpenChange={setShowSuccess}>
        <DialogContent className="max-w-xs text-center">
          <div className="flex flex-col items-center gap-3 py-4">
            <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-lg font-bold text-foreground">Profile Completed!</h2>
            <p className="text-sm text-muted-foreground">Your profile has been set up successfully</p>
          </div>
        </DialogContent>
      </Dialog>

      <StudentBottomNav />
    </div>
  );
};

export default StudentHome;
