import {
  LayoutDashboard, Users, ScanLine, Receipt, Armchair, BarChart3,
  ClipboardList, Settings, LogOut, BookOpen, UserCheck, Moon, Sun, Coins, MessageCircle,
  UserCog, CreditCard,
} from 'lucide-react';
import { NavLink } from '@/components/NavLink';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useLibrary } from '@/hooks/useLibrary';
import NotificationBell from '@/components/NotificationBell';
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  SidebarFooter, useSidebar,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';

const navItems = [
  { title: 'Dashboard', url: '/dashboard', icon: LayoutDashboard },
  { title: 'Students', url: '/members', icon: Users },
  { title: 'Requests', url: '/membership-requests', icon: UserCheck },
  { title: 'Scanner', url: '/scanner', icon: ScanLine },
  { title: 'Seats', url: '/seats', icon: Armchair },
  { title: 'Billing', url: '/billing', icon: Receipt },
  { title: 'Analytics', url: '/analytics', icon: BarChart3 },
  { title: 'Attendance', url: '/attendance-history', icon: ClipboardList },
  { title: 'Messages', url: '/admin/chat', icon: MessageCircle },
  { title: 'Staff', url: '/staff', icon: UserCog },
  { title: 'Settings', url: '/settings', icon: Settings },
  { title: 'Subscription', url: '/admin/subscription', icon: CreditCard },
  { title: 'Earn Apps', url: '/admin/earn-apps', icon: Coins },
];

/* iOS-style theme switch with sun/moon */
function ThemeSwitch({ collapsed }: { collapsed: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  return (
    <button
      onClick={toggleTheme}
      aria-label="Toggle theme"
      className={`w-full flex items-center ${collapsed ? 'justify-center' : 'justify-between'} gap-2 px-2 py-1.5 rounded-lg hover:bg-muted/50 transition-colors`}
    >
      {!collapsed && <span className="text-xs font-medium text-muted-foreground">Appearance</span>}
      <div
        role="switch"
        aria-checked={isDark}
        className={`relative h-7 w-14 rounded-full transition-colors duration-300 ${
          isDark ? 'bg-slate-800' : 'bg-amber-200/60'
        }`}
      >
        {/* sun on left */}
        <Sun className={`absolute left-1.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 transition-opacity ${isDark ? 'opacity-30 text-slate-400' : 'opacity-100 text-amber-600'}`} />
        {/* moon on right */}
        <Moon className={`absolute right-1.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 transition-opacity ${isDark ? 'opacity-100 text-slate-100' : 'opacity-30 text-slate-500'}`} />
        {/* thumb */}
        <motion.div
          layout
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          className={`absolute top-0.5 ${isDark ? 'right-0.5' : 'left-0.5'} w-6 h-6 rounded-full bg-white shadow-md flex items-center justify-center`}
        >
          {isDark ? (
            <Moon className="w-3.5 h-3.5 text-slate-700" />
          ) : (
            <Sun className="w-3.5 h-3.5 text-amber-500" />
          )}
        </motion.div>
      </div>
    </button>
  );
}

export function AdminSidebar() {
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';
  const { signOut, profile } = useAuth();
  const { data: library } = useLibrary();
  const username = (profile as any)?.username;

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="px-3 py-4">
            <div className="flex items-center gap-2 w-full">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4 text-primary-foreground" />
              </div>
              {!collapsed && (
                <div className="overflow-hidden flex-1">
                  <p className="text-sm font-bold text-foreground truncate">{library?.name || 'Navadhyay'}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{username ? `@${username}` : 'Admin Panel'}</p>
                </div>
              )}
              {!collapsed && <NotificationBell />}
            </div>
          </SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink to={item.url} end className="hover:bg-muted/50" activeClassName="bg-accent/10 text-accent font-medium">
                      <item.icon className="mr-2 h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-3 space-y-2 border-t border-border/50">
        <ThemeSwitch collapsed={collapsed} />
        <Button
          variant="ghost"
          className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
          onClick={signOut}
        >
          <LogOut className="w-4 h-4 mr-2" />
          {!collapsed && 'Sign Out'}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
