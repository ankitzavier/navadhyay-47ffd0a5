import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useLibrary } from '@/hooks/useLibrary';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import AdminLayout from '@/components/AdminLayout';
import { Link } from 'react-router-dom';
import { Armchair, BarChart3, Settings, LogOut, ChevronRight, BookOpen, ClipboardList, UserCheck, Moon } from 'lucide-react';

const More = () => {
  const { signOut } = useAuth();
  const { data: library } = useLibrary();
  const { theme, toggleTheme } = useTheme();

  const menuItems = [
    { icon: UserCheck, label: 'Membership Requests', path: '/membership-requests', desc: 'Approve or reject student requests' },
    { icon: Armchair, label: 'Seat Management', path: '/seats', desc: 'View & manage seats' },
    { icon: BarChart3, label: 'Analytics', path: '/analytics', desc: 'Usage & revenue insights' },
    { icon: ClipboardList, label: 'Attendance History', path: '/attendance-history', desc: 'Check-in/out logs' },
    { icon: Settings, label: 'Library Settings', path: '/settings', desc: 'Update library details' },
  ];

  return (
    <AdminLayout title="More">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <Card className="border-0 shadow-sm mb-6">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center">
              <BookOpen className="w-7 h-7 text-primary-foreground" />
            </div>
            <div>
              <h2 className="font-bold text-foreground">{library?.name ?? 'My Library'}</h2>
              <p className="text-sm text-muted-foreground">{library?.address || 'No address set'}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{library?.total_seats} seats · {library?.pricing_model} pricing</p>
            </div>
          </CardContent>
        </Card>

        {/* Dark Mode Toggle */}
        <Card className="border-0 shadow-sm mb-4">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center"><Moon className="w-5 h-5 text-foreground" /></div>
              <span className="font-medium text-foreground text-sm">Dark Mode</span>
            </div>
            <Switch checked={theme === 'dark'} onCheckedChange={toggleTheme} />
          </CardContent>
        </Card>

        <div className="space-y-2 mb-6">
          {menuItems.map(({ icon: Icon, label, path, desc }) => (
            <Link key={path} to={path}>
              <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center"><Icon className="w-5 h-5 text-accent" /></div>
                  <div className="flex-1"><p className="font-medium text-foreground text-sm">{label}</p><p className="text-xs text-muted-foreground">{desc}</p></div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        <Button variant="outline" className="w-full h-12 text-destructive border-destructive/20 hover:bg-destructive/5" onClick={signOut}>
          <LogOut className="w-4 h-4 mr-2" /> Sign Out
        </Button>
      </div>
    </AdminLayout>
  );
};

export default More;
