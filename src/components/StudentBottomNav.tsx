import { Link, useLocation } from 'react-router-dom';
import { useScrollDirection } from '@/hooks/useScrollDirection';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { isStudentPrimaryTab } from '@/lib/innerPages';
import { VecHome, VecCompass, VecScanCenter, VecBook, VecDots, VecPlus } from '@/components/vectors';

const StudentBottomNav = () => {
  const location = useLocation();
  const visible = useScrollDirection();
  const { user } = useAuth();

  if (!isStudentPrimaryTab(location.pathname)) return null;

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

  // QR attendance is only meaningful for students enrolled in a library/coaching.
  // Everyone else gets a "Sell" shortcut in the centre slot instead.
  const { data: hasMembership = false } = useQuery({
    queryKey: ['has-approved-membership', user?.id],
    queryFn: async () => {
      const { count } = await supabase
        .from('student_memberships')
        .select('id', { count: 'exact', head: true })
        .eq('student_user_id', user!.id)
        .eq('status', 'approved');
      return (count || 0) > 0;
    },
    enabled: !!user,
    staleTime: 60_000,
  });

  const navItems = [
    { icon: VecHome, label: 'Home', path: '/student/home', prominent: false },
    { icon: VecCompass, label: 'Marketplace', path: '/student/explore', prominent: false },
    hasMembership
      ? { icon: VecScanCenter, label: 'Scanner', path: '/student/scanner', prominent: true }
      : { icon: VecPlus, label: 'Sell', path: '/student/create-listing', prominent: true },
    { icon: VecBook, label: 'My Hub', path: '/student/my-library', prominent: false },
    { icon: VecDots, label: 'More', path: '/student/more', prominent: false },
  ];


  return (
    <nav className={`fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-lg border-t border-border z-50 transition-transform duration-300 md:hidden ${visible ? 'translate-y-0' : 'translate-y-full'}`}>
      <div className="max-w-lg mx-auto flex items-end justify-around py-1.5">
        {navItems.map(({ icon: Icon, label, path, prominent }) => {
          const isActive = location.pathname === path || (path !== '/student/home' && location.pathname.startsWith(path));
          const showBadge = label === 'More' && unreadCount > 0;
          return (
            <Link key={path} to={path} className={`relative flex flex-col items-center gap-0.5 px-2 rounded-lg transition-colors min-w-0 ${
              prominent ? 'py-1 -mt-3' : 'py-1.5'
            } ${isActive ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}`}>
              {prominent ? (
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${isActive ? 'bg-accent text-accent-foreground' : 'bg-primary text-primary-foreground'}`}>
                  <Icon className="w-6 h-6" />
                </div>
              ) : (
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {showBadge && (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[9px] font-bold flex items-center justify-center">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </div>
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
