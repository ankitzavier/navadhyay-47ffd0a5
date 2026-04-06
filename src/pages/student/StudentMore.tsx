import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import StudentBottomNav from '@/components/StudentBottomNav';
import { LogOut, Moon, HelpCircle, Shield, ChevronRight, User, Bell, ArrowLeft, PenLine, BookOpen, MessageCircle, ShoppingBag, GraduationCap, Mail } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

const StudentMore = () => {
  const { signOut, profile, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const { data: notices } = useQuery({
    queryKey: ['student-notices', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase.from('notifications').select('*')
        .eq('user_id', user.id).eq('type', 'notice')
        .order('created_at', { ascending: false }).limit(10);
      return data || [];
    },
    enabled: !!user,
  });

  const { data: contactRequests } = useQuery({
    queryKey: ['contact-requests', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase.from('notifications').select('*')
        .eq('user_id', user.id).eq('type', 'contact_request')
        .order('created_at', { ascending: false }).limit(20);
      return data || [];
    },
    enabled: !!user,
  });

  const tools = [
    { icon: PenLine, label: 'Notes', color: 'bg-accent/10 text-accent', action: () => navigate('/student/notes') },
    { icon: MessageCircle, label: 'Chatbot', color: 'bg-purple-500/10 text-purple-600', action: () => navigate('/student/chat') },
    { icon: GraduationCap, label: 'Community', color: 'bg-blue-500/10 text-blue-600', action: () => toast.info('Coming soon!') },
    { icon: ShoppingBag, label: 'Earn Money', color: 'bg-green-500/10 text-green-600', action: () => navigate('/student/earn') },
  ];

  const unreadRequests = contactRequests?.filter((r: any) => !r.read).length || 0;

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6 max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground">More</h1>
        </div>

        {/* Profile Card */}
        <Link to="/student/profile">
          <Card className="border-0 shadow-sm mb-4">
            <CardContent className="p-4 flex items-center gap-3">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="" className="w-12 h-12 rounded-full object-cover" />
              ) : (
                <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center"><User className="w-5 h-5 text-accent" /></div>
              )}
              <div className="flex-1">
                <p className="font-semibold text-foreground">{profile?.display_name || 'Student'}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </CardContent>
          </Card>
        </Link>

        {/* Notices Section */}
        {notices && notices.length > 0 && (
          <Card className="border-0 shadow-sm mb-4">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <Bell className="w-4 h-4 text-accent" />
                <span className="font-medium text-foreground text-sm">Notices from Libraries</span>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {notices.map((n: any) => (
                  <div key={n.id} className="p-3 rounded-xl bg-muted/50">
                    <p className="text-xs font-semibold text-foreground">{n.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">{new Date(n.created_at).toLocaleDateString('en-IN')}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tools Section */}
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 mt-4">Tools</h2>
        <div className="grid grid-cols-2 gap-2 mb-4">
          {tools.map(({ icon: Icon, label, color, action }) => (
            <Card key={label} className="border-0 shadow-sm cursor-pointer hover:shadow-md transition-shadow" onClick={action}>
              <CardContent className="p-4 flex flex-col items-center gap-2">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}><Icon className="w-5 h-5" /></div>
                <span className="text-xs font-medium text-foreground">{label}</span>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* My Listings */}
        <Card className="border-0 shadow-sm mb-2 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/listings')}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-orange-500/10 flex items-center justify-center"><BookOpen className="w-4 h-4 text-orange-600" /></div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">My Listings</p>
              <p className="text-xs text-muted-foreground">Manage your room/service listings</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>

        {/* Requests / Contact */}
        <Card className="border-0 shadow-sm mb-2 cursor-pointer hover:shadow-md transition-shadow" onClick={() => toast.info('Contact requests details coming soon!')}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center"><Mail className="w-4 h-4 text-blue-600" /></div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">Requests / Contact</p>
              <p className="text-xs text-muted-foreground">Inquiries on your listings</p>
            </div>
            {unreadRequests > 0 && (
              <Badge className="bg-destructive text-destructive-foreground border-0 text-[10px]">{unreadRequests}</Badge>
            )}
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>

        {/* Settings */}
        <div className="space-y-2 mb-6 mt-4">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center"><Moon className="w-4 h-4 text-foreground" /></div>
                <span className="text-sm font-medium text-foreground">Dark Mode</span>
              </div>
              <Switch checked={theme === 'dark'} onCheckedChange={toggleTheme} />
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/help')}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center"><HelpCircle className="w-4 h-4 text-foreground" /></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">Help & Support</p>
                <p className="text-xs text-muted-foreground">Get help with your account</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/privacy')}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center"><Shield className="w-4 h-4 text-foreground" /></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">Privacy & Terms</p>
                <p className="text-xs text-muted-foreground">Read our policies</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </CardContent>
          </Card>
        </div>

        <Button variant="outline" className="w-full h-12 text-destructive border-destructive/20 hover:bg-destructive/5" onClick={signOut}>
          <LogOut className="w-4 h-4 mr-2" /> Sign Out
        </Button>
      </div>
      <StudentBottomNav />
    </div>
  );
};

export default StudentMore;
