import { Link, useLocation } from 'react-router-dom';
import { Home, Search, ScanLine, BookOpen, MoreHorizontal } from 'lucide-react';
import { useScrollDirection } from '@/hooks/useScrollDirection';

const navItems = [
  { icon: Home, label: 'Home', path: '/student/home' },
  { icon: Search, label: 'Discover', path: '/student/search' },
  { icon: ScanLine, label: 'Scanner', path: '/student/scanner' },
  { icon: BookOpen, label: 'My Library', path: '/student/my-library' },
  { icon: MoreHorizontal, label: 'More', path: '/student/more' },
];

const StudentBottomNav = () => {
  const location = useLocation();
  const visible = useScrollDirection();

  return (
    <nav className={`fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-lg border-t border-border z-50 transition-transform duration-300 md:hidden ${visible ? 'translate-y-0' : 'translate-y-full'}`}>
      <div className="max-w-lg mx-auto flex items-center justify-around py-1.5">
        {navItems.map(({ icon: Icon, label, path }) => {
          const isActive = location.pathname === path || (path !== '/student/home' && location.pathname.startsWith(path));
          return (
            <Link key={path} to={path} className={`flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg transition-colors min-w-0 ${isActive ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}`}>
              <Icon className="w-5 h-5" />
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
