import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { isStudentPrimaryTab } from '@/lib/innerPages';
import { VecHome, VecCompass, VecScanCenter, VecBook, VecDots, VecPlus } from '@/components/vectors';
import HomeVectorScene, { type HomeScene } from '@/components/student/HomeVectorScene';

const StudentBottomNav = () => {
  const location = useLocation();
  const { user } = useAuth();

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['unread-count', user?.id],
    queryFn: async () => {
      if (!user) return 0;
      const { count } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('receiver_id', user.id)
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
      if (!user) return false;
      const { count } = await supabase
        .from('student_memberships')
        .select('id', { count: 'exact', head: true })
        .eq('student_user_id', user.id)
        .eq('status', 'approved');
      return (count || 0) > 0;
    },
    enabled: !!user,
    staleTime: 60_000,
  });

  if (!isStudentPrimaryTab(location.pathname)) return null;

  const navItems = [
    { scene: 'home' as HomeScene, label: 'Home', path: '/student/home' },
    { scene: 'search' as HomeScene, label: 'Marketplace', path: '/student/explore' },
    hasMembership
      ? { scene: 'scanner' as HomeScene, label: 'Scanner', path: '/student/scanner' }
      : { scene: 'sell' as HomeScene, label: 'Sell', path: '/student/create-listing' },
    { scene: 'hub' as HomeScene, label: 'My Hub', path: '/student/my-library' },
    { scene: 'more' as HomeScene, label: 'More', path: '/student/more' },
  ];


  return (
    <nav aria-label="Student navigation" className="student-mobile-dock fixed inset-x-5 bottom-[max(16px,env(safe-area-inset-bottom))] z-50 rounded-[28px] border px-2 py-2 md:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-5 items-end">
        {navItems.map(({ scene, label, path }) => {
          const isActive = location.pathname === path || (path !== '/student/home' && location.pathname.startsWith(path));
          const showBadge = label === 'More' && unreadCount > 0;
          return (
            <Link key={path} to={path} aria-current={isActive ? 'page' : undefined} className={`relative flex h-[52px] min-w-0 flex-col items-center justify-center gap-1 rounded-[18px] px-1 transition-colors ${isActive ? 'bg-primary/10 text-primary' : 'text-student-gray hover:bg-card/60 hover:text-student-ink'}`}>
              <div className="relative">
                <HomeVectorScene kind={scene} className="h-6 w-6" />
                {showBadge && <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-bold text-destructive-foreground">{unreadCount > 99 ? '99+' : unreadCount}</span>}
              </div>
              <span className="max-w-full truncate text-[10px] font-semibold">{label}</span>
              {isActive && <span aria-hidden="true" className="absolute bottom-0.5 h-1 w-1 rounded-full bg-primary" />}
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default StudentBottomNav;
