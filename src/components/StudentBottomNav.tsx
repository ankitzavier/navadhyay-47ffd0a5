import { Link, useLocation } from '@/lib/router-compat';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { isStudentPrimaryTab } from '@/lib/innerPages';
import { House, Search, ScanLine, Plus, LayoutGrid, Ellipsis } from 'lucide-react';
import { Button } from '@/components/ui/button';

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
    { icon: House, label: 'Home', path: '/student/home', tone: 'text-student-blue', active: 'bg-student-blue/15 text-student-blue' },
    { icon: Search, label: 'Explore', path: '/student/explore', tone: 'text-student-green', active: 'bg-student-green/15 text-student-green' },
    hasMembership
      ? { icon: ScanLine, label: 'Scanner', path: '/student/scanner', tone: 'text-student-orange', active: 'bg-student-orange/15 text-student-orange' }
      : { icon: Plus, label: 'Sell', path: '/student/create-listing', tone: 'text-student-orange', active: 'bg-student-orange/15 text-student-orange' },
    { icon: LayoutGrid, label: 'My Hub', path: '/student/my-library', tone: 'text-student-green', active: 'bg-student-green/15 text-student-green' },
    { icon: Ellipsis, label: 'More', path: '/student/more', tone: 'text-student-blue', active: 'bg-student-blue/15 text-student-blue' },
  ];


  return (
    <nav aria-label="Student navigation" className="student-mobile-dock fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-50 rounded-full border p-1.5 md:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-5 items-end">
        {navItems.map(({ icon: Icon, label, path, tone, active }) => {
          const isActive = location.pathname === path || (path !== '/student/home' && location.pathname.startsWith(path));
          const showBadge = label === 'More' && unreadCount > 0;
          return (
            <Button asChild variant="ghost" key={path} className={`relative h-[58px] min-w-0 flex-col gap-1 rounded-full px-0 py-1 hover:bg-card/40 hover:text-student-ink [&_svg]:size-6 ${isActive ? active : 'text-student-gray'}`}>
            <Link to={path} aria-label={label} aria-current={isActive ? 'page' : undefined}>
              <div className="relative">
                <Icon aria-hidden="true" className={isActive ? '' : tone} strokeWidth={isActive ? 2.4 : 2} />
                {showBadge && <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-bold text-destructive-foreground">{unreadCount > 99 ? '99+' : unreadCount}</span>}
              </div>
              <span className="max-w-full truncate text-[10px] font-semibold">{label}</span>
            </Link>
            </Button>
          );
        })}
      </div>
    </nav>
  );
};

export default StudentBottomNav;
