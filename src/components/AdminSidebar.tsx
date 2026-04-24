import {
  LayoutDashboard, Users, ScanLine, Receipt, Armchair, BarChart3,
  ClipboardList, Settings, LogOut, BookOpen, UserCheck, Moon, Sun, GraduationCap, Coins, MessageCircle,
  UserCog, Users2,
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

const navItems = [
  { title: 'Dashboard', url: '/dashboard', icon: LayoutDashboard },
  { title: 'Students', url: '/members', icon: Users },
  { title: 'Students', url: '/students', icon: GraduationCap },
  { title: 'Requests', url: '/membership-requests', icon: UserCheck },
  { title: 'Scanner', url: '/scanner', icon: ScanLine },
  { title: 'Seats', url: '/seats', icon: Armchair },
  { title: 'Billing', url: '/billing', icon: Receipt },
  { title: 'Analytics', url: '/analytics', icon: BarChart3 },
  { title: 'Attendance', url: '/attendance-history', icon: ClipboardList },
  { title: 'Messages', url: '/admin/chat', icon: MessageCircle },
  { title: 'My Listings', url: '/admin/listings', icon: ClipboardList },
  { title: 'Settings', url: '/settings', icon: Settings },
  { title: 'Earn Apps', url: '/admin/earn-apps', icon: Coins },
];

const workspaceItems = [
  { title: 'Staff', url: '/staff', icon: UserCog },
  { title: 'Team Access', url: '/workspace', icon: Users2 },
];

export function AdminSidebar() {
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';
  const { signOut, profile } = useAuth();
  const { data: library } = useLibrary();
  const { theme, toggleTheme } = useTheme();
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

        {/* Workspace group — staff records & team access */}
        <SidebarGroup>
          {!collapsed && (
            <SidebarGroupLabel className="px-3 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              Workspace
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent>
            <SidebarMenu>
              {workspaceItems.map((item) => (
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

      <SidebarFooter className="p-3 space-y-2">
        <Button variant="ghost" size="sm" className="w-full justify-start" onClick={toggleTheme}>
          {theme === 'dark' ? <Sun className="w-4 h-4 mr-2" /> : <Moon className="w-4 h-4 mr-2" />}
          {!collapsed && (theme === 'dark' ? 'Light Mode' : 'Dark Mode')}
        </Button>
        <Button variant="ghost" className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/5" onClick={signOut}>
          <LogOut className="w-4 h-4 mr-2" />
          {!collapsed && 'Sign Out'}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
