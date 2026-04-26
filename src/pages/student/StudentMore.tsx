import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import StudentBottomNav from '@/components/StudentBottomNav';
import { LogOut, ChevronRight, User, ArrowLeft, PenLine, MessageCircle, Share2, Coins, Building2, BookOpen, MessageSquare, HelpCircle, Repeat, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

const StudentMore = () => {
  const { signOut, profile, availableRoles, activateRole } = useAuth();
  const navigate = useNavigate();

  const hasAdmin = availableRoles.includes('admin');
  const hasStudent = availableRoles.includes('student');

  const switchToAdmin = async () => {
    if (!hasAdmin) {
      await activateRole('admin');
      toast.success('Admin role added! Switching…');
    } else {
      await activateRole('admin');
    }
    navigate('/dashboard');
  };

  const tools = [
    { icon: PenLine, label: 'Notes', color: 'bg-accent/10 text-accent', action: () => navigate('/student/notes') },
    { icon: MessageCircle, label: 'Chatbot', color: 'bg-purple-500/10 text-purple-600', action: () => navigate('/student/chat') },
    { icon: Coins, label: 'Earn Money', color: 'bg-green-500/10 text-green-600', action: () => navigate('/student/earn') },
  ];

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6 max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground">More</h1>
        </div>

        {/* Library card (if student is a member of one) — placeholder shows profile */}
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
                <p className="text-xs text-muted-foreground">{(profile as any)?.username ? `@${(profile as any).username}` : 'View & edit your profile'}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </CardContent>
          </Card>
        </Link>

        {/* Tools */}
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 mt-4">Tools</h2>
        <div className="grid grid-cols-3 gap-2 mb-4">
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

        {/* Invite Friends */}
        <Card className="border-0 shadow-sm mb-6 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/invite')}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-pink-500/10 flex items-center justify-center"><Share2 className="w-4 h-4 text-pink-600" /></div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">Invite Friends</p>
              <p className="text-xs text-muted-foreground">Share & earn level boosts together</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>

        {/* Account / Role switcher — works for accounts with both roles, or to add admin role */}
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 mt-4">Account</h2>
        <Card className="border-0 shadow-sm mb-2 cursor-pointer hover:shadow-md transition-shadow" onClick={switchToAdmin}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-500/10 flex items-center justify-center">
              {hasAdmin ? <Repeat className="w-4 h-4 text-indigo-600" /> : <ShieldCheck className="w-4 h-4 text-indigo-600" />}
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">
                {hasAdmin ? 'Switch to Admin' : 'Become an Admin'}
              </p>
              <p className="text-xs text-muted-foreground">
                {hasAdmin ? 'Same email, switch roles anytime' : 'Use the same email for student + admin'}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>

        {/* About & Support */}
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 mt-4">Support</h2>

        <Card className="border-0 shadow-sm mb-2 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/feedback')}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-pink-500/10 flex items-center justify-center"><MessageSquare className="w-4 h-4 text-pink-600" /></div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">Send Feedback</p>
              <p className="text-xs text-muted-foreground">Tell us how to improve 💬</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm mb-2 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/help')}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center"><HelpCircle className="w-4 h-4 text-blue-600" /></div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">Help & FAQ</p>
              <p className="text-xs text-muted-foreground">Common questions answered</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm mb-6 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/about')}>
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
