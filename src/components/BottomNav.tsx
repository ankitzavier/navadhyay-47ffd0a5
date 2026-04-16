import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, ScanLine, GraduationCap, MoreHorizontal } from 'lucide-react';
import { useScrollDirection } from '@/hooks/useScrollDirection';

const navItems = [
  { icon: LayoutDashboard, label: 'Home', path: '/dashboard' },
  { icon: Users, label: 'Members', path: '/members' },
  { icon: ScanLine, label: 'Scanner', path: '/scanner' },
  { icon: GraduationCap, label: 'Students', path: '/students' },
  { icon: MoreHorizontal, label: 'More', path: '/more' },
];

const BottomNav = () => {
  const location = useLocation();
  const visible = useScrollDirection();

  return (
    <nav className={`fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50 transition-transform duration-300 md:hidden ${visible ? 'translate-y-0' : 'translate-y-full'}`}>
      <div className="max-w-lg mx-auto flex items-center justify-around py-2">
        {navItems.map(({ icon: Icon, label, path }) => {
          const isActive = location.pathname === path;
          return (
            <Link key={path} to={path} className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg transition-colors ${isActive ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}`}>
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{label}</span>
            </Link>
          );
        })}
      </div>
      <div className="h-[env(safe-area-inset-bottom)]" />
    </nav>
  );
};

export default BottomNav;
