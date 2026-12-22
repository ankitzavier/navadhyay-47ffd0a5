import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import StudentBottomNav from '@/components/StudentBottomNav';
import { LogOut, ChevronRight, User, ArrowLeft, PenLine, MessageCircle, Share2, Coins, Building2, BookOpen, MessageSquare, HelpCircle, Flame, Trophy, MapPin, GraduationCap, Bookmark, Users, Calculator, Copy } from 'lucide-react';
import { Link, useNavigate } from '@/lib/router-compat';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { triggerHaptic } from '@/hooks/usePullToRefresh';

const StudentMore = () => {
  const { signOut, profile, user } = useAuth();
  const navigate = useNavigate();

  const { data: stats } = useQuery({
    queryKey: ['student-more-stats', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [listingsRes, membershipsRes, logsRes] = await Promise.all([
        supabase.from('listings').select('id', { count: 'exact', head: true }).eq('user_id', user!.id),
        supabase.from('student_memberships').select('id', { count: 'exact', head: true }).eq('student_user_id', user!.id).eq('status', 'approved'),
        supabase.from('attendance_logs').select('entry_time').order('entry_time', { ascending: false }).limit(60),
      ]);
      const days = new Set((logsRes.data || []).map(l => new Date(l.entry_time).toISOString().split('T')[0]));
      let streak = 0;
      for (let i = 0; i < 30; i++) {
        const d = new Date(); d.setDate(d.getDate() - i);
        if (days.has(d.toISOString().split('T')[0])) streak++;
        else if (i > 0) break;
      }
      return {
        listings: listingsRes.count ?? 0,
        libraries: membershipsRes.count ?? 0,
        streak,
      };
    },
  });

  const tools = [
    { icon: PenLine, label: 'Notes', color: 'bg-accent/10 text-accent', action: () => navigate('/student/notes') },
    { icon: Bookmark, label: 'My Saves', color: 'bg-blue-500/10 text-blue-600', action: () => navigate('/student/saves') },
    { icon: Users, label: 'Study Buddies', color: 'bg-teal-500/10 text-teal-600', action: () => navigate('/student/buddies') },
    { icon: MessageCircle, label: 'Chatbot', color: 'bg-purple-500/10 text-purple-600', action: () => navigate('/student/chat') },
    { icon: Coins, label: 'Earn Money', color: 'bg-green-500/10 text-green-600', action: () => navigate('/student/earn') },
  ];

  const p = profile as any;
  const referralCode = p?.referral_code || '';
  const copyReferral = () => {
    if (!referralCode) return;
    navigator.clipboard.writeText(`Join Navadhyay with my code: ${referralCode}\nhttps://navadhyay.lovable.app/auth?ref=${referralCode}`);
    triggerHaptic();
    toast.success('Referral link copied!');
  };
  const goals = (p?.goals || []) as string[];
  const goalLabel: Record<string, string> = { jee: 'JEE', neet: 'NEET', upsc: 'UPSC', bank: 'Bank/SSC', boards: 'Boards', study: 'Self-study' };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6 max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground">More</h1>
        </div>

        {/* Identity / Profile card — mirrors admin's library card */}
        <Link to="/student/profile" className="block mb-6">
          <Card className="border-0 shadow-xs overflow-hidden hover:shadow-md transition-shadow">
            <CardContent className="p-0">
              <div className="p-4 flex items-center gap-4 border-b border-border">
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="" className="w-14 h-14 rounded-2xl object-cover shrink-0" />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-accent flex items-center justify-center shrink-0">
                    <User className="w-7 h-7 text-accent-foreground" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h2 className="font-bold text-foreground truncate">{profile?.display_name || 'Student'}</h2>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">
                    {p?.username ? `@${p.username}` : 'Tap to complete profile'}
                    {p?.city ? ` · ${p.city}` : ''}
                  </p>
                  <p className="text-[10px] text-accent mt-0.5">Tap to edit</p>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </div>

              {/* Stats strip */}
              <div className="grid grid-cols-3 divide-x divide-border">
                <div className="p-3 flex flex-col items-center">
                  <div className="flex items-center gap-1 text-warning"><Flame className="w-3.5 h-3.5" /><span className="text-base font-bold text-foreground">{stats?.streak ?? 0}</span></div>
                  <span className="text-[10px] text-muted-foreground mt-0.5">Day streak</span>
                </div>
                <div className="p-3 flex flex-col items-center">
                  <div className="flex items-center gap-1 text-accent"><BookOpen className="w-3.5 h-3.5" /><span className="text-base font-bold text-foreground">{stats?.libraries ?? 0}</span></div>
                  <span className="text-[10px] text-muted-foreground mt-0.5">Libraries</span>
                </div>
                <div className="p-3 flex flex-col items-center">
                  <div className="flex items-center gap-1 text-orange-500"><Trophy className="w-3.5 h-3.5" /><span className="text-base font-bold text-foreground">{stats?.listings ?? 0}</span></div>
                  <span className="text-[10px] text-muted-foreground mt-0.5">Listings</span>
                </div>
              </div>

              {/* Chip strip */}
              {(goals.length > 0 || p?.class_name || p?.course || p?.pin_code) && (
                <div className="p-4 pt-3 border-t border-border">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">About you</p>
                  <div className="flex flex-wrap gap-1.5">
                    {goals.slice(0, 2).map(g => (
                      <span key={g} className="text-[11px] bg-accent/10 text-accent px-2.5 py-1 rounded-full flex items-center gap-1">
                        <GraduationCap className="w-3 h-3" /> {goalLabel[g] || g}
                      </span>
                    ))}
                    {p?.class_name && <span className="text-[11px] bg-muted text-muted-foreground px-2.5 py-1 rounded-full">Class {p.class_name}</span>}
                    {p?.course && <span className="text-[11px] bg-muted text-muted-foreground px-2.5 py-1 rounded-full">{p.course}</span>}
                    {p?.pin_code && (
                      <span className="text-[11px] bg-muted text-muted-foreground px-2.5 py-1 rounded-full flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {p.pin_code}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </Link>


        {/* ── Tools ── (Tools + My Listings first, then Earn & Refer) */}
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 mt-4">Tools</h2>
        <div className="grid grid-cols-3 gap-2 mb-4">
          {tools.filter(t => t.label !== 'Earn Money').map(({ icon: Icon, label, color, action }) => (
            <Card key={label} className="border-0 shadow-xs cursor-pointer hover:shadow-md transition-shadow" onClick={action}>
              <CardContent className="p-4 flex flex-col items-center gap-2">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}><Icon className="w-5 h-5" /></div>
                <span className="text-xs font-medium text-foreground">{label}</span>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* My Listings */}
        <Card className="border-0 shadow-xs mb-6 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/listings')}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-orange-500/10 flex items-center justify-center"><BookOpen className="w-4 h-4 text-orange-600" /></div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">My Listings</p>
              <p className="text-xs text-muted-foreground">Manage your room/service listings</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>

        {/* ── Earn & Refer ── */}
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 mt-4">Earn & Refer</h2>
        <Card
          className="border-0 shadow-md mb-2 cursor-pointer hover:shadow-lg transition-shadow overflow-hidden bg-gradient-to-br from-pink-500/15 via-accent/10 to-orange-500/10"
          onClick={() => navigate('/student/invite')}
        >
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-500 to-orange-500 flex items-center justify-center shadow-md shrink-0">
              <Share2 className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-bold text-foreground">Invite Friends & Earn</p>
                <span className="text-[9px] bg-pink-500 text-white px-1.5 py-0.5 rounded-full font-bold">💸 NEW</span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">Share your code · Level boost for both</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xs mb-2 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/earn')}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-green-500/10 flex items-center justify-center"><Coins className="w-4 h-4 text-green-600" /></div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">Earn Money</p>
              <p className="text-xs text-muted-foreground">Curated apps to earn online</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>

        {/* Small referral link copy */}
        <button
          type="button"
          onClick={copyReferral}
          className="w-full mb-6 flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
        >
          <Copy className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <span className="text-[11px] text-muted-foreground truncate flex-1 text-left font-mono">
            {referralCode ? `navadhyay.lovable.app/auth?ref=${referralCode}` : 'Referral link unavailable'}
          </span>
          <span className="text-[11px] font-semibold text-accent shrink-0">Copy</span>
        </button>





        {/* About & Support */}
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 mt-4">Support</h2>

        <Card className="border-0 shadow-xs mb-2 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/feedback')}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-pink-500/10 flex items-center justify-center"><MessageSquare className="w-4 h-4 text-pink-600" /></div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">Send Feedback</p>
              <p className="text-xs text-muted-foreground">Tell us how to improve 💬</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xs mb-2 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/help')}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center"><HelpCircle className="w-4 h-4 text-blue-600" /></div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">Help & FAQ</p>
              <p className="text-xs text-muted-foreground">Common questions answered</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xs mb-6 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/about')}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-accent/10 flex items-center justify-center"><Building2 className="w-4 h-4 text-accent" /></div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">About Navadhyay</p>
              <p className="text-xs text-muted-foreground">Privacy & Terms</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>

        <Button variant="outline" className="w-full h-12 text-destructive border-destructive/20 hover:bg-destructive/5" onClick={signOut}>
          <LogOut className="w-4 h-4 mr-2" /> Sign Out
        </Button>
      </div>
      <StudentBottomNav />
    </div>
  );
};

export default StudentMore;
