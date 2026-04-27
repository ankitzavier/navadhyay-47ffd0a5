import { Link, useLocation } from 'react-router-dom';
import { Home, Search, ScanLine, BookOpen, MoreHorizontal, MessageCircle } from 'lucide-react';
import { useScrollDirection } from '@/hooks/useScrollDirection';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const navItems = [
  { icon: Home, label: 'Home', path: '/student/home' },
  { icon: Search, label: 'Discover', path: '/student/search' },
  { icon: ScanLine, label: 'Scanner', path: '/student/scanner', prominent: true },
  { icon: BookOpen, label: 'My Hub', path: '/student/my-library' },
  { icon: MoreHorizontal, label: 'More', path: '/student/more' },
];

// Only show bottom nav on the 5 primary tabs. Inner pages (more sub-pages,
// chat, profile, listings detail, etc.) get a focused header instead.
const PRIMARY_TABS = [
  '/student/home',
  '/student/search',
  '/student/scanner',
  '/student/my-library',
  '/student/more',
];

const StudentBottomNav = () => {
  const location = useLocation();
  const visible = useScrollDirection();
  const { user } = useAuth();

  const isPrimaryTab = PRIMARY_TABS.includes(location.pathname);
  if (!isPrimaryTab) return null;

  // Unread message count
  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['unread-count', user?.id],
    queryFn: async () => {
      const { count } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('receiver_id', user!.id)
        .eq('read', false);
      return count || 0;
    },
    enabled: !!user,
    refetchInterval: 30000,
  });

  return (
    <nav className={`fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-lg border-t border-border z-50 transition-transform duration-300 md:hidden ${visible ? 'translate-y-0' : 'translate-y-full'}`}>
      <div className="max-w-lg mx-auto flex items-end justify-around py-1.5">
        {navItems.map(({ icon: Icon, label, path, prominent }) => {
          const isActive = location.pathname === path || (path !== '/student/home' && location.pathname.startsWith(path));
          return (
            <Link key={path} to={path} className={`flex flex-col items-center gap-0.5 px-2 rounded-lg transition-colors min-w-0 ${
              prominent ? 'py-1 -mt-3' : 'py-1.5'
            } ${isActive ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}`}>
              {prominent ? (
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${isActive ? 'bg-accent text-accent-foreground' : 'bg-primary text-primary-foreground'}`}>
                  <Icon className="w-6 h-6" />
                </div>
              ) : (
                <Icon className="w-5 h-5" />
              )}
              <span className="text-[10px] font-medium truncate">{label}</span>
            </Link>
          );
        })}
      </div>
      <div className="h-[env(safe-area-inset-bottom)]" />
    </nav>
  );
};

export default StudentBottomNav;
