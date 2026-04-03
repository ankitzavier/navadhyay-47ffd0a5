import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import StudentBottomNav from '@/components/StudentBottomNav';
import { LogOut, Moon, HelpCircle, Shield, ChevronRight, User } from 'lucide-react';
import { Link } from 'react-router-dom';

const StudentMore = () => {
  const { signOut, profile, user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-8 max-w-lg mx-auto">
        <h1 className="text-xl font-bold text-foreground mb-6">More</h1>

        {/* Profile Card */}
        <Link to="/student/profile">
          <Card className="border-0 shadow-sm mb-6">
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

        {/* Settings */}
        <div className="space-y-2 mb-6">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center"><Moon className="w-4 h-4 text-foreground" /></div>
                <span className="text-sm font-medium text-foreground">Dark Mode</span>
              </div>
              <Switch checked={theme === 'dark'} onCheckedChange={toggleTheme} />
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center"><HelpCircle className="w-4 h-4 text-foreground" /></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">Help & Support</p>
                <p className="text-xs text-muted-foreground">Get help with your account</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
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
