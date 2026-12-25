import { useState, useCallback, useEffect, memo } from 'react';

import { useNavigate } from '@/lib/router-compat';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useIsMobile } from '@/hooks/use-mobile';
import {
  Users, GraduationCap, Shield, Search, BookOpen, Coins, Ban, CheckCircle, Star,
  ExternalLink, LogOut, Plus, Edit2, Trash2, MessageSquare, ClipboardList, Settings,
  MoreHorizontal, Eye, Share2, Copy, AlertTriangle, Mail, PanelLeftClose, PanelLeftOpen, Send,
  ShieldAlert, ShieldCheck, UserCheck, KeyRound, Flag, X as XIcon, Users2, Home as HomeIcon, ChevronRight,
} from 'lucide-react';
import { SecurityTimelinePanel } from '@/components/master/SecurityTimelinePanel';
import { toast } from 'sonner';
import { ListingTypePicker, ListingPickerType } from '@/components/ListingTypePicker';
import { ListingFormDialog } from '@/components/ListingFormDialog';
import { AddListingWizard } from '@/components/master/AddListingWizard';
import { ListingFilters } from '@/components/master/ListingFilters';
import VerifiedBadge from '@/components/VerifiedBadge';
import { LIBRARY_COLUMNS, LISTING_COLUMNS } from '@/lib/dbColumns';

import { MASTER_EMAIL } from '@/lib/constants';

type TabKey = 'home' | 'users' | 'students' | 'admins' | 'moderation' | 'admin-approvals' | 'coaching' | 'listings' | 'workspace' | 'earn-apps' | 'feedback' | 'security' | 'settings' | 'more';

const sidebarItems: { key: TabKey; label: string; icon: any }[] = [
  { key: 'home', label: 'Home', icon: HomeIcon },
  { key: 'students', label: 'Students', icon: GraduationCap },
  { key: 'admins', label: 'Admins', icon: BookOpen },
  { key: 'moderation', label: 'Moderation Queue', icon: ShieldAlert },
  { key: 'coaching', label: 'Coaching Centers', icon: Settings },
  { key: 'listings', label: 'Listings', icon: ClipboardList },
  { key: 'workspace', label: 'Workspace', icon: Users2 },
  { key: 'earn-apps', label: 'Earn Apps', icon: Coins },
  { key: 'feedback', label: 'Feedback', icon: MessageSquare },
  { key: 'security', label: 'Security Timeline', icon: ShieldCheck },
];

// Mobile bottom nav: [Home] [Users]  (+)  [Mod] [More]
// The center "+" is rendered as a raised FAB inside the bar.
const mobileNavItems: { key: TabKey; label: string; icon: any }[] = [
  { key: 'home', label: 'Home', icon: HomeIcon },
  { key: 'users', label: 'Users', icon: Users },
  { key: 'moderation', label: 'Mod', icon: ShieldAlert },
  { key: 'more', label: 'More', icon: MoreHorizontal },
];

const MasterAdmin = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [moreOpen, setMoreOpen] = useState(false);
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window === 'undefined') return true;
    return localStorage.getItem('master_sidebar_open') !== 'false';
  });
  useEffect(() => {
    localStorage.setItem('master_sidebar_open', String(sidebarOpen));
  }, [sidebarOpen]);

  const [wizardOpen, setWizardOpen] = useState(false);

  // Live pending admin requests count — drives the red badge on the sidebar
  const { data: pendingAdminCount = 0 } = useQuery({
    queryKey: ['pending-admin-count'],
    staleTime: 30000,
    queryFn: async () => {
      const { count } = await supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('admin_status', 'pending');
      return count || 0;
    },
  });

  // Realtime: any profile / listing / library change refreshes the relevant queries
  // so the master sees flagged items, approvals & verifications without a refresh.
  useEffect(() => {
    const invalidateAll = () => {
      queryClient.invalidateQueries({ queryKey: ['pending-admin-count'] });
      queryClient.invalidateQueries({ queryKey: ['admin-approvals'] });
      queryClient.invalidateQueries({ queryKey: ['master-admins'] });
      queryClient.invalidateQueries({ queryKey: ['master-students'] });
      queryClient.invalidateQueries({ queryKey: ['master-stats'] });
      queryClient.invalidateQueries({ queryKey: ['home-recent-students'] });
      queryClient.invalidateQueries({ queryKey: ['home-recent-admins'] });
      queryClient.invalidateQueries({ queryKey: ['home-recent-listings'] });
    };
    const channel = supabase
      .channel('master-admin-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, invalidateAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'listings' }, () => {
        queryClient.invalidateQueries({ queryKey: ['mod-listings'] });
        queryClient.invalidateQueries({ queryKey: ['master-listings'] });
        queryClient.invalidateQueries({ queryKey: ['master-stats'] });
        queryClient.invalidateQueries({ queryKey: ['home-recent-listings'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'libraries' }, () => {
        queryClient.invalidateQueries({ queryKey: ['mod-libraries'] });
        queryClient.invalidateQueries({ queryKey: ['master-coaching'] });
        queryClient.invalidateQueries({ queryKey: ['master-stats'] });
        queryClient.invalidateQueries({ queryKey: ['home-recent-admins'] });
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'community_messages' }, () => {
        queryClient.invalidateQueries({ queryKey: ['master-feedback'] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_roles' }, invalidateAll)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [queryClient]);

  // Esc closes sidebar on desktop
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && sidebarOpen && !isMobile) setSidebarOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sidebarOpen, isMobile]);

  if (!user || user.email !== MASTER_EMAIL) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="max-w-sm w-full">
          <CardContent className="p-8 text-center">
            <Shield className="w-12 h-12 text-destructive mx-auto mb-4" />
            <h2 className="text-lg font-bold text-foreground mb-2">Access Denied</h2>
            <p className="text-sm text-muted-foreground mb-4">This page is restricted to the Super Admin.</p>
            <Button onClick={() => navigate('/')}>Go Home</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleTabChange = (key: TabKey) => {
    if (key === 'more') {
      setMoreOpen(true);
    } else {
      setActiveTab(key);
      setMoreOpen(false);
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'home': return <HomeOverview onJump={setActiveTab} />;
      case 'users': return <UsersPanel search={search} />;
      case 'students': return <StudentsList search={search} />;
      case 'admins': return <AdminsList search={search} />;
      case 'moderation': return <ModerationQueue search={search} />;
      case 'admin-approvals': return <AdminApprovalsList search={search} />;
      case 'coaching': return <CoachingList search={search} userId={user.id} />;
      case 'listings': return <ListingsList search={search} />;
      case 'workspace': return <WorkspacePanel />;
      case 'earn-apps': return <EarnAppsList search={search} />;
      case 'feedback': return <ReviewsList search={search} />;
      case 'security': return <SecurityTimelinePanel onJump={(t) => setActiveTab(t as TabKey)} />;
      default: return <HomeOverview onJump={setActiveTab} />;
    }
  };

  const inviteLink = `${window.location.origin}/auth`;
  const copyInviteLink = () => {
    navigator.clipboard.writeText(inviteLink);
    toast.success('Invite link copied!');
  };
  const shareInvite = () => {
    const text = encodeURIComponent(`Join Navadhyay! Sign up here: ${inviteLink}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  // Desktop layout with FIXED ChatGPT-style sidebar
  if (!isMobile) {
    return (
      <div className="min-h-screen bg-background">
        {/* Fixed Sidebar — width stays constant; only translate moves it offscreen */}
        <aside
          className={`fixed top-0 left-0 h-screen w-64 border-r border-border bg-card flex flex-col z-30 transition-transform duration-300 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="p-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5 text-primary-foreground" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-foreground truncate">Super Admin</p>
                <p className="text-[10px] text-muted-foreground truncate">{MASTER_EMAIL}</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {sidebarItems.map(item => {
              const showBadge = item.key === 'admin-approvals' && pendingAdminCount > 0;
              return (
                <button key={item.key} onClick={() => setActiveTab(item.key)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === item.key ? 'bg-accent/10 text-accent' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}>
                  <item.icon className="w-4 h-4" />
                  <span className="flex-1 text-left">{item.label}</span>
                  {showBadge && (
                    <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold">
                      {pendingAdminCount > 99 ? '99+' : pendingAdminCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Quick actions */}
          <div className="p-3 space-y-1 border-t border-border">
            <Button variant="default" size="sm" className="w-full justify-start gap-2 text-xs" onClick={() => setWizardOpen(true)}>
              <Plus className="w-3.5 h-3.5" /> Add Listing
            </Button>
            <Button variant="outline" size="sm" className="w-full justify-start gap-2 text-xs" onClick={shareInvite}>
              <Share2 className="w-3.5 h-3.5" /> Invite People
            </Button>
            <Button variant="ghost" className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/5 text-xs" onClick={signOut}>
              <LogOut className="w-3.5 h-3.5 mr-2" /> Sign Out
            </Button>
          </div>
        </aside>

        {/* Main content area shifts when sidebar opens */}
        <div className={`flex flex-col min-h-screen transition-all duration-300 ${sidebarOpen ? 'ml-64' : 'ml-0'}`}>
          <header className="sticky top-0 z-20 h-14 flex items-center border-b border-border px-6 bg-card/95 backdrop-blur-sm gap-4">
            {/* Top-right toggle — but actually placed left for ChatGPT-style hide/unhide */}
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 -ml-2"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
            >
              {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            </Button>
            <h1 className="text-lg font-semibold text-foreground capitalize">
              {activeTab === 'admin-approvals' ? 'Admin Requests' : activeTab.replace('-', ' ')}
            </h1>
            <div className="flex-1" />
            <Button variant="ghost" size="sm" className="gap-1.5 text-xs" onClick={copyInviteLink}>
              <Copy className="w-3.5 h-3.5" /> Copy Invite
            </Button>
            <div className="relative w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9" />
            </div>
          </header>

          <main className="flex-1 p-6">
            <StatsCards />
            <div className="mt-6">{renderContent()}</div>
          </main>
        </div>

        <AddListingWizard
          open={wizardOpen}
          onOpenChange={setWizardOpen}
          onCreated={() => {
            queryClient.invalidateQueries({ queryKey: ['master-listings'] });
            queryClient.invalidateQueries({ queryKey: ['master-coaching'] });
            queryClient.invalidateQueries({ queryKey: ['master-stats'] });
          }}
        />
      </div>
    );
  }

  // Mobile layout — new shell: greeting header + 5-slot bottom nav with center FAB.
  const showSearch = activeTab !== 'home';
  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Greeting header — no app logo, no inline "+" */}
      <div className="sticky top-0 z-30 bg-background/85 backdrop-blur-lg border-b border-border px-4 py-3">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">Welcome 👋</p>
            <h1 className="text-2xl font-bold text-foreground leading-tight tracking-tight">Super Admin</h1>
            <p className="text-[10px] text-muted-foreground truncate">{user.email || MASTER_EMAIL}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-md ring-2 ring-background">
              <Shield className="w-5 h-5 text-primary-foreground" />
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 mt-4 pb-4">
        {showSearch && (
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>
        )}
        {renderContent()}
      </div>

      {/* Mobile Bottom Nav with center FAB */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-sm border-t border-border safe-area-bottom">
        <div className="relative grid grid-cols-5 items-center h-16 px-2">
          {/* Slot 1 */}
          <BottomItem item={mobileNavItems[0]} activeTab={activeTab} moreOpen={moreOpen} onClick={() => handleTabChange(mobileNavItems[0].key)} />
          {/* Slot 2 */}
          <BottomItem item={mobileNavItems[1]} activeTab={activeTab} moreOpen={moreOpen} onClick={() => handleTabChange(mobileNavItems[1].key)} badgeCount={pendingAdminCount} />
          {/* Slot 3: raised "+" FAB */}
          <div className="flex justify-center">
            <button
              onClick={() => setWizardOpen(true)}
              className="-mt-7 w-14 h-14 rounded-full bg-accent text-accent-foreground shadow-lg shadow-accent/30 flex items-center justify-center active:scale-95 transition-transform"
              aria-label="Create listing"
            >
              <Plus className="w-6 h-6" strokeWidth={2.5} />
            </button>
          </div>
          {/* Slot 4 */}
          <BottomItem item={mobileNavItems[2]} activeTab={activeTab} moreOpen={moreOpen} onClick={() => handleTabChange(mobileNavItems[2].key)} />
          {/* Slot 5 */}
          <BottomItem item={mobileNavItems[3]} activeTab={activeTab} moreOpen={moreOpen} onClick={() => handleTabChange(mobileNavItems[3].key)} />
        </div>
      </div>

      {/* Full-screen More page */}
      {moreOpen && (
        <div className="fixed inset-0 z-50 bg-background overflow-y-auto">
          <div className="sticky top-0 bg-background/95 backdrop-blur-sm border-b border-border px-4 py-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-foreground">More</h2>
            <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setMoreOpen(false)}>
              <XIcon className="w-5 h-5" />
            </Button>
          </div>
          <div className="p-4 space-y-2 pb-32">
            {([
              { key: 'listings' as TabKey, label: 'Listings', desc: 'All marketplace posts', icon: ClipboardList },
              { key: 'workspace' as TabKey, label: 'Workspace', desc: 'Team, editors, staff invites', icon: Users2 },
              { key: 'coaching' as TabKey, label: 'Coaching Centers', desc: 'Manage institutions', icon: Settings },
              { key: 'earn-apps' as TabKey, label: 'Earn Apps', desc: 'Earning partner apps', icon: Coins },
              { key: 'feedback' as TabKey, label: 'Feedback', desc: 'Reviews & user replies', icon: MessageSquare },
              { key: 'admin-approvals' as TabKey, label: 'Admin Requests', desc: 'Approve new admins', icon: UserCheck },
              { key: 'security' as TabKey, label: 'Security Timeline', desc: 'Recent privacy & safety fixes', icon: ShieldCheck },
            ]).map(item => (
              <button key={item.key} onClick={() => { setActiveTab(item.key); setMoreOpen(false); }}
                className="w-full flex items-center gap-3 px-4 py-4 rounded-2xl bg-card border border-border hover:bg-muted text-left">
                <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
                  <item.icon className="w-5 h-5 text-accent" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">{item.label}</p>
                  <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </button>
            ))}
            <button onClick={() => { shareInvite(); setMoreOpen(false); }}
              className="w-full flex items-center gap-3 px-4 py-4 rounded-2xl bg-card border border-border hover:bg-muted text-left">
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
                <Share2 className="w-5 h-5 text-accent" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">Invite People</p>
                <p className="text-[11px] text-muted-foreground">Share signup link on WhatsApp</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </button>
            <button onClick={() => { copyInviteLink(); setMoreOpen(false); }}
              className="w-full flex items-center gap-3 px-4 py-4 rounded-2xl bg-card border border-border hover:bg-muted text-left">
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
                <Copy className="w-5 h-5 text-accent" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">Copy Invite Link</p>
                <p className="text-[11px] text-muted-foreground truncate">{inviteLink}</p>
              </div>
            </button>

            {/* Share with friends — native share, falls back to copy */}
            <button
              onClick={async () => {
                const shareUrl = window.location.origin;
                const shareData = { title: 'Navadhyay', text: 'Check out Navadhyay — study, find libraries & earn!', url: shareUrl };
                try {
                  if (navigator.share) await navigator.share(shareData);
                  else { await navigator.clipboard.writeText(shareUrl); toast.success('Link copied!'); }
                } catch {}
                setMoreOpen(false);
              }}
              className="w-full flex items-center gap-3 px-4 py-4 rounded-2xl bg-card border border-border hover:bg-muted text-left">
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
                <Share2 className="w-5 h-5 text-accent" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">Share with friends</p>
                <p className="text-[11px] text-muted-foreground">Send the app link to anyone</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </button>

            {/* Logout — destructive, anchored at the bottom of More */}
            <button
              onClick={() => { setMoreOpen(false); signOut(); }}
              className="w-full flex items-center gap-3 px-4 py-4 rounded-2xl bg-destructive/5 border border-destructive/30 hover:bg-destructive/10 text-left mt-4">
              <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center shrink-0">
                <LogOut className="w-5 h-5 text-destructive" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-destructive">Log out</p>
                <p className="text-[11px] text-muted-foreground">Sign out of the Super Admin account</p>
              </div>
            </button>
          </div>
        </div>
      )}

      <AddListingWizard
        open={wizardOpen}
        onOpenChange={setWizardOpen}
        onCreated={() => {
          queryClient.invalidateQueries({ queryKey: ['master-listings'] });
          queryClient.invalidateQueries({ queryKey: ['master-coaching'] });
          queryClient.invalidateQueries({ queryKey: ['master-stats'] });
        }}
      />
    </div>
  );
};

/* Bottom-nav item used in the mobile shell */
const BottomItem = ({ item, activeTab, moreOpen, onClick, badgeCount }: {
  item: { key: TabKey; label: string; icon: any };
  activeTab: TabKey;
  moreOpen: boolean;
  onClick: () => void;
  badgeCount?: number;
}) => {
  const isActive = item.key === 'more' ? moreOpen : activeTab === item.key;
  const Icon = item.icon;
  return (
    <button onClick={onClick}
      className={`relative flex flex-col items-center gap-0.5 py-1.5 transition-colors ${
        isActive ? 'text-accent' : 'text-muted-foreground'
      }`}>
      <Icon className="w-5 h-5" />
      <span className="text-[10px] font-medium">{item.label}</span>
      {!!badgeCount && badgeCount > 0 && (
        <span className="absolute top-0 right-2 min-w-[16px] h-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[9px] font-bold flex items-center justify-center">
          {badgeCount > 9 ? '9+' : badgeCount}
        </span>
      )}
    </button>
  );
};



/* ── Home Overview — quick stats + recent activity ── */
const HomeOverview = memo(({ onJump }: { onJump: (k: TabKey) => void }) => {
  const { data: recentStudents = [] } = useQuery({
    queryKey: ['home-recent-students'],
    staleTime: 30000,
    queryFn: async () => {
      const { data: roles } = await supabase.from('user_roles').select('user_id').eq('role', 'student').limit(50);
      const ids = (roles || []).map((r: any) => r.user_id);
      if (!ids.length) return [];
      const { data } = await supabase.from('profiles').select('user_id, display_name, avatar_url, city, created_at').in('user_id', ids).order('created_at', { ascending: false }).limit(5);
      return data || [];
    },
  });

  const { data: recentAdmins = [] } = useQuery({
    queryKey: ['home-recent-admins'],
    staleTime: 30000,
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('user_id, display_name, avatar_url, city, admin_status, created_at').in('admin_status', ['pending', 'approved']).order('created_at', { ascending: false }).limit(5);
      return data || [];
    },
  });

  const { data: recentListings = [] } = useQuery({
    queryKey: ['home-recent-listings'],
    staleTime: 30000,
    queryFn: async () => {
      const { data } = await supabase.from('listings').select('id, title, image_url, type, city, approval_status, created_at').order('created_at', { ascending: false }).limit(5);
      return data || [];
    },
  });

  return (
    <div className="space-y-5">
      <StatsCards />

      {/* Recent Students */}
      <SectionCard title="Recent Students" onView={() => onJump('students')}>
        {recentStudents.length === 0 ? (
          <EmptyRow label="No students yet" />
        ) : (
          recentStudents.map((s: any) => (
            <div key={s.user_id} className="flex items-center gap-3 py-2">
              <div className="w-9 h-9 rounded-full bg-accent/10 flex items-center justify-center overflow-hidden shrink-0">
                {s.avatar_url ? <img src={s.avatar_url} alt="" className="w-full h-full object-cover" /> : <GraduationCap className="w-4 h-4 text-accent" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{s.display_name || 'Unnamed'}</p>
                <p className="text-[10px] text-muted-foreground truncate">{s.city || '—'}</p>
              </div>
              <p className="text-[10px] text-muted-foreground shrink-0">{timeAgo(s.created_at)}</p>
            </div>
          ))
        )}
      </SectionCard>

      {/* Recent Admins */}
      <SectionCard title="Recent Admins" onView={() => onJump('admins')}>
        {recentAdmins.length === 0 ? (
          <EmptyRow label="No admin signups" />
        ) : (
          recentAdmins.map((a: any) => (
            <div key={a.user_id} className="flex items-center gap-3 py-2">
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden shrink-0">
                {a.avatar_url ? <img src={a.avatar_url} alt="" className="w-full h-full object-cover" /> : <BookOpen className="w-4 h-4 text-primary" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-medium text-foreground truncate">{a.display_name || 'Unnamed'}</p>
                  {a.admin_status === 'pending' && <Badge variant="outline" className="text-[9px] h-4 px-1.5 border-amber-500 text-amber-600">Pending</Badge>}
                  {a.admin_status === 'approved' && <Star className="w-3 h-3 fill-accent text-accent" />}
                </div>
                <p className="text-[10px] text-muted-foreground truncate">{a.city || '—'}</p>
              </div>
              <p className="text-[10px] text-muted-foreground shrink-0">{timeAgo(a.created_at)}</p>
            </div>
          ))
        )}
      </SectionCard>

      {/* Latest Listings */}
      <SectionCard title="Latest Listings" onView={() => onJump('listings')}>
        {recentListings.length === 0 ? (
          <EmptyRow label="No listings yet" />
        ) : (
          recentListings.map((l: any) => (
            <div key={l.id} className="flex items-center gap-3 py-2">
              <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center overflow-hidden shrink-0">
                {l.image_url ? <img src={l.image_url} alt="" className="w-full h-full object-cover" /> : <ClipboardList className="w-4 h-4 text-muted-foreground" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{l.title || 'Untitled'}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <Badge variant="secondary" className="text-[9px] h-4 px-1.5 capitalize">{l.type}</Badge>
                  {l.approval_status === 'pending' && <Badge variant="outline" className="text-[9px] h-4 px-1.5 border-amber-500 text-amber-600">Pending</Badge>}
                  {l.approval_status === 'approved' && <Badge className="text-[9px] h-4 px-1.5 bg-green-500/15 text-green-700 dark:text-green-400 border-0">Approved</Badge>}
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground shrink-0">{timeAgo(l.created_at)}</p>
            </div>
          ))
        )}
      </SectionCard>
    </div>
  );
});
HomeOverview.displayName = 'HomeOverview';

const SectionCard = ({ title, onView, children }: { title: string; onView: () => void; children: React.ReactNode }) => (
  <Card>
    <CardContent className="p-4">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-sm font-bold text-foreground">{title}</h3>
        <button onClick={onView} className="text-[11px] font-medium text-accent inline-flex items-center gap-0.5 hover:underline">
          View all <ChevronRight className="w-3 h-3" />
        </button>
      </div>
      <div className="divide-y divide-border">{children}</div>
    </CardContent>
  </Card>
);

const EmptyRow = ({ label }: { label: string }) => (
  <p className="text-xs text-muted-foreground text-center py-4">{label}</p>
);

const timeAgo = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso).getTime();
  const diff = Math.max(0, Date.now() - d);
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'now';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const days = Math.floor(h / 24);
  return `${days}d`;
};

/* ── Users Panel — segmented Students / Admins / Added by Master ── */
const UsersPanel = memo(({ search }: { search: string }) => {
  const [tab, setTab] = useState<'students' | 'admins' | 'master-listed'>('students');
  return (
    <div className="space-y-3">
      <div className="inline-flex bg-muted rounded-full p-0.5 flex-wrap">
        {([
          { key: 'students' as const, label: 'Students', icon: GraduationCap },
          { key: 'admins' as const, label: 'Admins', icon: BookOpen },
          { key: 'master-listed' as const, label: 'Added by Super Admin', icon: Star },
        ]).map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex items-center gap-1.5 px-3 h-9 text-xs rounded-full transition-colors ${
              tab === t.key ? 'bg-background text-foreground shadow-xs font-semibold' : 'text-muted-foreground'
            }`}>
            <t.icon className="w-3.5 h-3.5" /> {t.label}
          </button>
        ))}
      </div>
      {tab === 'students' && <StudentsList search={search} />}
      {tab === 'admins' && <AdminsList search={search} />}
      {tab === 'master-listed' && <MasterListedPanel search={search} />}
    </div>
  );
});
UsersPanel.displayName = 'UsersPanel';

/* ── Master-Listed Panel — items added directly by Master Admin ── */
const MasterListedPanel = memo(({ search }: { search: string }) => {
  const { data, isLoading } = useQuery({
    queryKey: ['master-listed', search],
    staleTime: 30000,
    queryFn: async () => {
      const [libs, lst] = await Promise.all([
        supabase.from('libraries').select('id, name, business_type, city, address, is_verified, created_at').eq('added_by_master', true).order('created_at', { ascending: false }),
        supabase.from('listings').select('id, title, type, city, area, created_at').eq('added_by_master', true).order('created_at', { ascending: false }),
      ]);
      const libRows = (libs.data || []).map((l: any) => ({ ...l, _kind: 'library' as const }));
      const lstRows = (lst.data || []).map((l: any) => ({ ...l, _kind: 'listing' as const, name: l.title }));
      return [...libRows, ...lstRows];
    },
  });
  const s = search.toLowerCase();
  const rows = (data || []).filter((r: any) =>
    !s || (r.name || '').toLowerCase().includes(s) || (r.city || '').toLowerCase().includes(s)
  );
  if (isLoading) return <SkeletonList />;
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">{rows.length} item(s) curated by Super Admin · shown with a yellow ⭐</p>
      {rows.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">Nothing added yet ✨</p>}
      {rows.map((r: any) => (
        <Card key={`${r._kind}-${r.id}`}>
          <CardContent className="p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0">
              <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="font-semibold text-sm text-foreground truncate">{r.name || 'Untitled'}</p>
                <VerifiedBadge addedByMaster verified iconOnly />
              </div>
              <p className="text-[11px] text-muted-foreground truncate">
                {(r.business_type || r.type || r._kind)} · {r.city || '—'}
              </p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
});
MasterListedPanel.displayName = 'MasterListedPanel';

/* ── Stats Cards ── */
const StatsCards = () => {
  const { data } = useQuery({
    queryKey: ['master-stats'],
    staleTime: 60000,
    queryFn: async () => {
      const [students, admins, apps, libraries, listings] = await Promise.all([
        supabase.from('user_roles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
        supabase.from('user_roles').select('id', { count: 'exact', head: true }).eq('role', 'admin'),
        supabase.from('earn_apps').select('id', { count: 'exact', head: true }),
        supabase.from('libraries').select('id', { count: 'exact', head: true }),
        supabase.from('listings').select('id', { count: 'exact', head: true }),
      ]);
      return {
        students: students.count || 0, admins: admins.count || 0, apps: apps.count || 0,
        libraries: libraries.count || 0, listings: listings.count || 0,
      };
    },
  });

  const stats = [
    { label: 'Students', value: data?.students ?? '—', icon: GraduationCap, color: 'text-accent' },
    { label: 'Admins', value: data?.admins ?? '—', icon: BookOpen, color: 'text-primary' },
    { label: 'Libraries', value: data?.libraries ?? '—', icon: BookOpen, color: 'text-accent' },
    { label: 'Listings', value: data?.listings ?? '—', icon: ClipboardList, color: 'text-primary' },
    { label: 'Apps', value: data?.apps ?? '—', icon: Coins, color: 'text-accent' },
  ];

  return (
    <div className="grid grid-cols-5 gap-2">
      {stats.map(s => (
        <Card key={s.label}>
          <CardContent className="p-2.5 text-center">
            <s.icon className={`w-4 h-4 mx-auto mb-1 ${s.color}`} />
            <p className="text-lg font-bold text-foreground">{s.value}</p>
            <p className="text-[9px] text-muted-foreground">{s.label}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

/* ── Students List ── */
/* ── Lightweight detail dialog: shows profile info + reviews for a student or admin ── */
const UserDetailDialog = ({ target, onClose }: { target: { userId: string; role: 'student' | 'admin' } | null; onClose: () => void }) => {
  const { data, isLoading } = useQuery({
    queryKey: ['master-user-detail', target?.userId, target?.role],
    enabled: !!target,
    queryFn: async () => {
      const userId = target!.userId;
      const [profileRes, librariesRes, reviewsAboutRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle(),
        target!.role === 'admin'
          ? supabase.from('libraries').select('id, name, business_type, is_verified, city').eq('admin_id', userId)
          : Promise.resolve({ data: [] as any[] }),
        Promise.resolve({ data: [] as any[] }),
      ]);
      const profile: any = profileRes.data;
      const libraries: any[] = (librariesRes as any).data || [];
      let reviews: any[] = [];
      if (target!.role === 'admin' && libraries.length) {
        const libIds = libraries.map(l => l.id);
        const { data: r } = await supabase.from('reviews').select('id, rating, text, created_at, library_id, user_id').in('library_id', libIds).order('created_at', { ascending: false }).limit(20);
        reviews = r || [];
      } else {
        const { data: r } = await supabase.from('reviews').select('id, rating, text, created_at, library_id').eq('user_id', userId).order('created_at', { ascending: false }).limit(20);
        reviews = r || [];
      }
      return { profile, libraries, reviews };
    },
  });

  const profile: any = data?.profile;
  const libraries: any[] = data?.libraries || [];
  const reviews: any[] = data?.reviews || [];

  return (
    <Dialog open={!!target} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {target?.role === 'admin' ? 'Admin profile' : 'Student profile'}
          </DialogTitle>
        </DialogHeader>
        {isLoading || !profile ? (
          <p className="text-sm text-muted-foreground py-6 text-center">Loading…</p>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-14 h-14 rounded-full bg-muted overflow-hidden flex items-center justify-center shrink-0">
                {profile.avatar_url ? <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" /> : (target?.role === 'admin' ? <BookOpen className="w-6 h-6 text-primary" /> : <GraduationCap className="w-6 h-6 text-accent" />)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-base font-bold text-foreground truncate">{profile.display_name || 'Unnamed'}</p>
                  <VerifiedBadge verified={profile.is_verified} />
                </div>
                {profile.username && <p className="text-[11px] text-accent">@{profile.username}</p>}
                <p className="text-[11px] text-muted-foreground capitalize">{target?.role}{profile.admin_status === 'pending' ? ' • Pending approval' : ''}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {profile.city && <InfoRow label="City" value={profile.city} />}
              {profile.pin_code && <InfoRow label="Pin code" value={profile.pin_code} />}
              {profile.course && <InfoRow label="Course" value={profile.course} />}
              {profile.class_name && <InfoRow label="Class" value={profile.class_name} />}
              {profile.college_name && <InfoRow label="College" value={profile.college_name} />}
              {profile.created_at && <InfoRow label="Joined" value={new Date(profile.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} />}
            </div>
            {profile.bio && (
              <div>
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">About</p>
                <p className="text-xs text-foreground">{profile.bio}</p>
              </div>
            )}

            {target?.role === 'admin' && (
              <div>
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1.5">Libraries / Institutions</p>
                {libraries.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">No institutions added.</p>
                ) : (
                  <div className="space-y-1.5">
                    {libraries.map((l) => (
                      <div key={l.id} className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-medium text-foreground truncate">{l.name}</p>
                            <VerifiedBadge verified={l.is_verified} iconOnly />
                          </div>
                          <p className="text-[10px] text-muted-foreground capitalize">{l.business_type}{l.city ? ` • ${l.city}` : ''}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div>
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1.5">
                Reviews {target?.role === 'admin' ? '(received)' : '(written)'}
              </p>
              {reviews.length === 0 ? (
                <p className="text-xs text-muted-foreground italic">No reviews yet.</p>
              ) : (
                <div className="space-y-2">
                  {reviews.map((r) => (
                    <div key={r.id} className="p-2 rounded-lg bg-muted/40">
                      <div className="flex items-center gap-1 mb-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={`w-3 h-3 ${i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30'}`} />
                        ))}
                        <span className="text-[10px] text-muted-foreground ml-1">{new Date(r.created_at).toLocaleDateString('en-IN')}</span>
                      </div>
                      {r.text && <p className="text-xs text-foreground">{r.text}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <div className="p-2 rounded-lg bg-muted/40">
    <p className="text-[9px] uppercase tracking-wide text-muted-foreground">{label}</p>
    <p className="text-xs font-medium text-foreground truncate">{value}</p>
  </div>
);

const StudentsList = memo(({ search }: { search: string }) => {
  const queryClient = useQueryClient();
  const [deleteConfirm, setDeleteConfirm] = useState<{ userId: string; name: string } | null>(null);
  const [deleteInput, setDeleteInput] = useState('');
  const [detailUser, setDetailUser] = useState<{ userId: string; role: 'student' | 'admin' } | null>(null);

  const { data: students = [], isLoading } = useQuery({
    queryKey: ['master-students'],
    staleTime: 30000,
    queryFn: async () => {
      const { data: roles } = await supabase.from('user_roles').select('user_id').eq('role', 'student');
      if (!roles?.length) return [];
      const ids = roles.map(r => r.user_id);
      const { data: profiles } = await supabase.from('profiles').select('*').in('user_id', ids);
      const byUid = new Map((profiles || []).map((p: any) => [p.user_id, p]));
      // Show every student role even if their profile row is missing
      return ids.map((uid) => byUid.get(uid) || { user_id: uid, id: uid, display_name: null });
    },
  });

  const blockMutation = useMutation({
    mutationFn: async ({ userId, block }: { userId: string; block: boolean }) => {
      const { error } = await (supabase.rpc as any)('master_set_profile_blocked', { _user_id: userId, _blocked: block });
      if (error) throw error;
    },
    onSuccess: (_, { block }) => {
      toast.success(block ? 'Student blocked (temporary)' : 'Student unblocked');
      queryClient.invalidateQueries({ queryKey: ['master-students'] });
    },
    onError: () => toast.error('Failed to update'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase.rpc('master_delete_user_profile', { _user_id: userId });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('User permanently deleted');
      queryClient.invalidateQueries({ queryKey: ['master-students'] });
      queryClient.invalidateQueries({ queryKey: ['master-stats'] });
      setDeleteConfirm(null);
      setDeleteInput('');
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : 'Failed to delete'),
  });

  const filtered = students.filter(s =>
    (s.display_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (s.city || '').toLowerCase().includes(search.toLowerCase()) ||
    (s.college_name || '').toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) return <SkeletonList />;

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">{filtered.length} students found</p>
      {filtered.map(s => {
        const isBlocked = (s as any).is_blocked;
        return (
          <Card key={s.id} className={isBlocked ? 'border-destructive/30 bg-destructive/5' : ''}>
            <CardContent className="p-3">
              <div className="flex items-start gap-3">
                <button onClick={() => setDetailUser({ userId: s.user_id, role: 'student' })} className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center shrink-0 overflow-hidden">
                  {s.avatar_url ? <img src={s.avatar_url} className="w-10 h-10 rounded-full object-cover" alt="" /> : <GraduationCap className="w-5 h-5 text-accent" />}
                </button>
                <button className="flex-1 min-w-0 text-left" onClick={() => setDetailUser({ userId: s.user_id, role: 'student' })}>
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold text-foreground truncate">{s.display_name || 'Unnamed'}</p>
                    <VerifiedBadge verified={(s as any).is_verified} iconOnly />
                    {isBlocked && <Badge variant="destructive" className="text-[9px] px-1.5 py-0">Blocked</Badge>}
                  </div>
                  <p className="text-[10px] text-muted-foreground">{s.city || '—'} • {s.college_name || '—'}</p>
                  <p className="text-[10px] text-muted-foreground">{s.course || '—'} • {s.class_name || '—'}</p>
                  {s.referral_code && <p className="text-[10px] text-primary mt-0.5">Referral: {s.referral_code} ({s.referral_count || 0} refs)</p>}
                </button>
                <div className="flex flex-col gap-1 shrink-0">
                  <Button variant={isBlocked ? 'outline' : 'secondary'} size="sm" className="text-xs h-7"
                    onClick={() => blockMutation.mutate({ userId: s.user_id, block: !isBlocked })} disabled={blockMutation.isPending}>
                    {isBlocked ? <><CheckCircle className="w-3 h-3 mr-1" /> Unblock</> : <><Ban className="w-3 h-3 mr-1" /> Block</>}
                  </Button>
                  <Button variant="ghost" size="sm" className="text-xs h-7 text-destructive hover:text-destructive"
                    onClick={() => setDeleteConfirm({ userId: s.user_id, name: s.display_name || 'Unnamed' })}>
                    <Trash2 className="w-3 h-3 mr-1" /> Delete
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
      {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No students found</p>}

      <UserDetailDialog target={detailUser} onClose={() => setDetailUser(null)} />

      {/* Safe Delete Confirmation Dialog */}
      <Dialog open={!!deleteConfirm} onOpenChange={(open) => { if (!open) { setDeleteConfirm(null); setDeleteInput(''); } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-5 h-5" /> Permanently Delete User
            </DialogTitle>
            <DialogDescription>
              This action cannot be undone. All data for <strong>{deleteConfirm?.name}</strong> will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 mt-2">
            <p className="text-xs text-muted-foreground">Type <strong>DELETE</strong> to confirm:</p>
            <Input value={deleteInput} onChange={e => setDeleteInput(e.target.value)} placeholder="Type DELETE" className="font-mono" />
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => { setDeleteConfirm(null); setDeleteInput(''); }}>Cancel</Button>
              <Button variant="destructive" className="flex-1" disabled={deleteInput !== 'DELETE' || deleteMutation.isPending}
                onClick={() => deleteConfirm && deleteMutation.mutate(deleteConfirm.userId)}>
                {deleteMutation.isPending ? 'Deleting...' : 'Delete Forever'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
});
StudentsList.displayName = 'StudentsList';

/* ── Admins List with Verified Toggle + Filters ── */
const AdminsList = memo(({ search }: { search: string }) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [cityFilter, setCityFilter] = useState('');
  const [pinFilter, setPinFilter] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [deleteConfirm, setDeleteConfirm] = useState<{ userId: string; name: string } | null>(null);
  const [deleteInput, setDeleteInput] = useState('');
  const [msgTarget, setMsgTarget] = useState<{ userId: string; name: string; libId?: string } | null>(null);
  const [msgText, setMsgText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [detailUser, setDetailUser] = useState<{ userId: string; role: 'student' | 'admin' } | null>(null);

  const toggleExpand = (uid: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(uid) ? next.delete(uid) : next.add(uid);
      return next;
    });

  const { data: admins = [], isLoading } = useQuery({
    queryKey: ['master-admins'],
    staleTime: 30000,
    queryFn: async () => {
      const { data: roles } = await supabase.from('user_roles').select('user_id').eq('role', 'admin');
      if (!roles?.length) return [];
      const ids = roles.map(r => r.user_id);
      const [profilesRes, librariesRes] = await Promise.all([
        supabase.from('profiles').select('*').in('user_id', ids),
        supabase.from('libraries').select('id, admin_id, name, business_type, is_verified, address').in('admin_id', ids),
      ]);
      const libs = librariesRes.data || [];
      const profiles = profilesRes.data || [];
      const profileByUid = new Map(profiles.map((p: any) => [p.user_id, p]));
      // Live student count per admin
      const libIds = libs.map((l) => l.id);
      let studentCounts: Record<string, number> = {};
      if (libIds.length) {
        const { data: members } = await supabase
          .from('members')
          .select('library_id')
          .in('library_id', libIds);
        (members || []).forEach((m: any) => {
          studentCounts[m.library_id] = (studentCounts[m.library_id] || 0) + 1;
        });
      }
      // IMPORTANT: build the row from user_roles, not profiles — so admins
      // without a profile row (e.g. trigger missed it) still appear in the list.
      return ids.map((uid) => {
        const p: any = profileByUid.get(uid) || { user_id: uid, id: uid, display_name: null };
        const myLibs = libs.filter((l) => l.admin_id === uid);
        const totalStudents = myLibs.reduce((sum, l) => sum + (studentCounts[l.id] || 0), 0);
        return { ...p, libraries: myLibs, totalStudents };
      });
    },
  });

  const verifyMutation = useMutation({
    mutationFn: async ({ libId, verified }: { libId: string; verified: boolean }) => {
      const { error } = await supabase.from('libraries').update({ is_verified: verified } as any).eq('id', libId);
      if (error) throw error;
    },
    onSuccess: (_, { verified }) => {
      toast.success(verified ? 'Library verified ✓' : 'Verification removed');
      queryClient.invalidateQueries({ queryKey: ['master-admins'] });
    },
    onError: () => toast.error('Failed to update'),
  });

  const blockMutation = useMutation({
    mutationFn: async ({ userId, block }: { userId: string; block: boolean }) => {
      const { error } = await (supabase.rpc as any)('master_set_profile_blocked', { _user_id: userId, _blocked: block });
      if (error) throw error;
    },
    onSuccess: (_, { block }) => {
      toast.success(block ? 'Admin blocked' : 'Admin unblocked');
      queryClient.invalidateQueries({ queryKey: ['master-admins'] });
    },
    onError: () => toast.error('Failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase.rpc('master_delete_user_profile', { _user_id: userId });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Admin permanently deleted');
      queryClient.invalidateQueries({ queryKey: ['master-admins'] });
      queryClient.invalidateQueries({ queryKey: ['master-stats'] });
      setDeleteConfirm(null);
      setDeleteInput('');
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : 'Failed to delete'),
  });

  const filtered = admins.filter(a => {
    const nameMatch = (a.display_name || '').toLowerCase().includes(search.toLowerCase());
    const cityMatch = !cityFilter || (a.city || '').toLowerCase().includes(cityFilter.toLowerCase()) ||
      a.libraries.some((l: any) => (l.address || '').toLowerCase().includes(cityFilter.toLowerCase()));
    const pinMatch = !pinFilter || (a.pin_code || '').includes(pinFilter);
    return nameMatch && cityMatch && pinMatch;
  });

  if (isLoading) return <SkeletonList />;

  return (
    <div className="space-y-3">
      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <Input placeholder="Filter by city..." value={cityFilter} onChange={e => setCityFilter(e.target.value)} className="h-8 text-xs w-40" />
        <Input placeholder="Pin code..." value={pinFilter} onChange={e => setPinFilter(e.target.value)} className="h-8 text-xs w-28" maxLength={6} />
        {(cityFilter || pinFilter) && <Button variant="ghost" size="sm" className="text-xs h-8" onClick={() => { setCityFilter(''); setPinFilter(''); }}>Clear</Button>}
      </div>
      <p className="text-xs text-muted-foreground">{filtered.length} admins found</p>
      {filtered.map(a => {
        const isBlocked = (a as any).is_blocked;
        const isVerified = (a as any).is_verified;
        const isOpen = expanded.has(a.user_id);
        const verifiedLibs = a.libraries.filter((l: any) => l.is_verified).length;
        return (
          <Card key={a.id} className={isBlocked ? 'border-destructive/30 bg-destructive/5' : ''}>
            <CardContent className="p-3">
              <div className="flex items-center gap-3">
                <button onClick={() => setDetailUser({ userId: a.user_id, role: 'admin' })} className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden" title="View profile">
                  {a.avatar_url ? <img src={a.avatar_url} className="w-10 h-10 rounded-full object-cover" alt="" /> : <BookOpen className="w-5 h-5 text-primary" />}
                </button>
                <button className="flex-1 min-w-0 text-left" onClick={() => setDetailUser({ userId: a.user_id, role: 'admin' })}>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="text-sm font-semibold text-foreground truncate">{a.display_name || 'Unnamed Admin'}</p>
                    <VerifiedBadge verified={isVerified} iconOnly />
                    {isBlocked && <Badge variant="destructive" className="text-[9px] px-1.5 py-0">Blocked</Badge>}
                  </div>
                  <p className="text-[10px] text-muted-foreground truncate">
                    {a.city || '—'}{a.pin_code ? ` • ${a.pin_code}` : ''} · 🏛 {a.libraries.length} · 👥 {a.totalStudents} student{a.totalStudents !== 1 ? 's' : ''}
                    {verifiedLibs > 0 && ` · ⭐ ${verifiedLibs}`}
                  </p>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="ghost" size="icon" className="h-7 w-7" title={isOpen ? 'Hide libraries' : 'Show libraries'}
                    onClick={() => toggleExpand(a.user_id)}>
                    <ChevronRight className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
                  </Button>
                  <Button variant="secondary" size="icon" className="h-7 w-7" title="Send in-app message"
                    onClick={() => setMsgTarget({ userId: a.user_id, name: a.display_name || 'Admin', libId: a.libraries[0]?.id })}>
                    <MessageSquare className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant={isBlocked ? 'outline' : 'secondary'} size="icon" className="h-7 w-7"
                    title={isBlocked ? 'Unblock admin' : 'Block admin'}
                    onClick={() => blockMutation.mutate({ userId: a.user_id, block: !isBlocked })}>
                    {isBlocked ? <CheckCircle className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive"
                    onClick={() => setDeleteConfirm({ userId: a.user_id, name: a.display_name || 'Unnamed' })}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
              {/* Collapsible libraries with verified toggle */}
              {isOpen && (
                <div className="ml-12 mt-3 space-y-1.5">
                  {a.libraries.length === 0 ? (
                    <p className="text-[11px] text-muted-foreground italic">No libraries yet — admin hasn't added any.</p>
                  ) : (
                    a.libraries.map((lib: any) => (
                      <div key={lib.id} className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-foreground truncate">{lib.name}</p>
                          <p className="text-[10px] text-muted-foreground capitalize">{lib.business_type}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {lib.is_verified && <Star className="w-3.5 h-3.5 fill-accent text-accent" />}
                          <label className="flex items-center gap-1.5 text-[10px] text-muted-foreground cursor-pointer">
                            <Switch
                              checked={!!lib.is_verified}
                              onCheckedChange={(checked) => verifyMutation.mutate({ libId: lib.id, verified: checked })}
                            />
                            Verified
                          </label>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
      {filtered.length === 0 && (
        <div className="text-center py-12 space-y-2">
          <BookOpen className="w-10 h-10 text-muted-foreground/40 mx-auto" />
          <p className="text-sm font-medium text-foreground">No admins yet</p>
          <p className="text-xs text-muted-foreground">Use the <strong>+</strong> button above to add a Library, Coaching, PG, Hostel or School.</p>
        </div>
      )}

      {/* Safe Delete Confirmation */}
      <Dialog open={!!deleteConfirm} onOpenChange={(open) => { if (!open) { setDeleteConfirm(null); setDeleteInput(''); } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-5 h-5" /> Permanently Delete Admin
            </DialogTitle>
            <DialogDescription>
              This will remove <strong>{deleteConfirm?.name}</strong> and all their data permanently.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 mt-2">
            <p className="text-xs text-muted-foreground">Type <strong>DELETE</strong> to confirm:</p>
            <Input value={deleteInput} onChange={e => setDeleteInput(e.target.value)} placeholder="Type DELETE" className="font-mono" />
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => { setDeleteConfirm(null); setDeleteInput(''); }}>Cancel</Button>
              <Button variant="destructive" className="flex-1" disabled={deleteInput !== 'DELETE' || deleteMutation.isPending}
                onClick={() => deleteConfirm && deleteMutation.mutate(deleteConfirm.userId)}>
                {deleteMutation.isPending ? 'Deleting...' : 'Delete Forever'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Master → Admin direct in-app message */}
      <Dialog open={!!msgTarget} onOpenChange={(o) => { if (!o) { setMsgTarget(null); setMsgText(''); } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Message {msgTarget?.name}</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <Textarea placeholder="Type your message..." value={msgText} onChange={e => setMsgText(e.target.value)} rows={4} />
            <Button className="w-full gap-2" disabled={!msgText.trim() || sendingMsg}
              onClick={async () => {
                if (!msgTarget || !user) return;
                setSendingMsg(true);
                const { error } = await supabase.from('messages').insert({
                  sender_id: user.id,
                  receiver_id: msgTarget.userId,
                  text: msgText.trim(),
                  library_id: msgTarget.libId || msgTarget.userId,
                } as any);
                if (!error) {
                  await supabase.from('notifications').insert({
                    user_id: msgTarget.userId,
                    title: '📩 Message from Super Admin',
                    message: msgText.trim().slice(0, 100),
                    type: 'message',
                  } as any);
                  toast.success('Message sent');
                  setMsgTarget(null);
                  setMsgText('');
                } else {
                  toast.error(error.message);
                }
                setSendingMsg(false);
              }}>
              {sendingMsg ? <Loader2_Icon /> : <><Send className="w-4 h-4" /> Send</>}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <UserDetailDialog target={detailUser} onClose={() => setDetailUser(null)} />
    </div>
  );
});
AdminsList.displayName = 'AdminsList';

const Loader2_Icon = () => <span className="inline-block w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />;

/* ── Listings Management with Filters ── */
const ListingsList = memo(({ search }: { search: string }) => {
  const queryClient = useQueryClient();
  const [selectedListing, setSelectedListing] = useState<any>(null);
  const [cityFilter, setCityFilter] = useState('');
  const [areaFilter, setAreaFilter] = useState('');
  const [pinFilter, setPinFilter] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [formType, setFormType] = useState<ListingPickerType | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const { data: listings = [], isLoading } = useQuery({
    queryKey: ['master-listings'],
    staleTime: 30000,
    queryFn: async () => {
      const { data } = await supabase.from('listings').select(LISTING_COLUMNS).order('created_at', { ascending: false });
      return data || [];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('listings').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Listing deleted');
      queryClient.invalidateQueries({ queryKey: ['master-listings'] });
      queryClient.invalidateQueries({ queryKey: ['master-stats'] });
    },
    onError: () => toast.error('Failed to delete'),
  });

  const filtered = listings.filter(l => {
    const searchMatch = (l.title || '').toLowerCase().includes(search.toLowerCase()) ||
      (l.access_code || '').toLowerCase().includes(search.toLowerCase()) ||
      (l.city || '').toLowerCase().includes(search.toLowerCase());
    const cityMatch = !cityFilter || (l.city || '').toLowerCase().includes(cityFilter.toLowerCase());
    const areaMatch = !areaFilter || (l.area || '').toLowerCase().includes(areaFilter.toLowerCase());
    const pinMatch = !pinFilter || (l.pin_code || '').includes(pinFilter);
    return searchMatch && cityMatch && areaMatch && pinMatch;
  });

  if (isLoading) return <SkeletonList />;

  return (
    <div className="space-y-3">
      {/* Filters + Add */}
      <div className="flex gap-2 flex-wrap items-center">
        <Input placeholder="City..." value={cityFilter} onChange={e => setCityFilter(e.target.value)} className="h-8 text-xs w-32" />
        <Input placeholder="Area..." value={areaFilter} onChange={e => setAreaFilter(e.target.value)} className="h-8 text-xs w-32" />
        <Input placeholder="Pin code..." value={pinFilter} onChange={e => setPinFilter(e.target.value)} className="h-8 text-xs w-28" maxLength={6} />
        {(cityFilter || areaFilter || pinFilter) && <Button variant="ghost" size="sm" className="text-xs h-8" onClick={() => { setCityFilter(''); setAreaFilter(''); setPinFilter(''); }}>Clear</Button>}
        <Button size="sm" className="h-8 text-xs ml-auto gap-1" onClick={() => setPickerOpen(true)}>
          <Plus className="w-3.5 h-3.5" /> Add Listing
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">{filtered.length} listings found — search by code, title, or city</p>
      {filtered.map(l => (
        <Card key={l.id}>
          <CardContent className="p-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center overflow-hidden shrink-0">
                {l.image_url ? <img src={l.image_url} className="w-10 h-10 object-cover rounded-lg" alt="" /> : <ClipboardList className="w-5 h-5 text-muted-foreground" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{l.title}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] font-mono text-accent bg-accent/10 px-1.5 py-0.5 rounded">{l.access_code}</span>
                  <Badge variant="secondary" className="text-[9px]">{l.type}</Badge>
                  {l.city && <span className="text-[10px] text-muted-foreground">{l.city}</span>}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSelectedListing(l)}>
                  <Eye className="w-3.5 h-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive"
                  onClick={() => { if (confirm('Delete this listing?')) deleteMutation.mutate(l.id); }}>
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
      {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No listings found</p>}

      <Dialog open={!!selectedListing} onOpenChange={() => setSelectedListing(null)}>
        <DialogContent className="max-w-sm max-h-[80vh] overflow-y-auto">
          {selectedListing && (
            <>
              <DialogHeader><DialogTitle>{selectedListing.title}</DialogTitle></DialogHeader>
              <div className="space-y-3 mt-2 text-sm">
                {selectedListing.image_url && <img src={selectedListing.image_url} alt="" className="w-full h-40 rounded-xl object-cover" />}
                <div className="flex items-center gap-2">
                  <span className="font-mono text-accent bg-accent/10 px-2 py-1 rounded text-xs">Code: {selectedListing.access_code}</span>
                  <Badge variant="secondary">{selectedListing.type}</Badge>
                </div>
                {selectedListing.description && <p className="text-muted-foreground">{selectedListing.description}</p>}
                {selectedListing.price && <p className="font-semibold text-foreground">₹{selectedListing.price}</p>}
                {selectedListing.address && <p className="text-muted-foreground">{selectedListing.address}</p>}
                {selectedListing.city && <p className="text-muted-foreground">City: {selectedListing.city}</p>}
                {selectedListing.area && <p className="text-muted-foreground">Area: {selectedListing.area}</p>}
                {selectedListing.pin_code && <p className="text-muted-foreground">Pin: {selectedListing.pin_code}</p>}
                <p className="text-[10px] text-muted-foreground">User ID: {selectedListing.user_id}</p>
                <Button variant="destructive" className="w-full" onClick={() => {
                  if (confirm('Delete?')) { deleteMutation.mutate(selectedListing.id); setSelectedListing(null); }
                }}>
                  <Trash2 className="w-4 h-4 mr-2" /> Delete Listing
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ListingTypePicker open={pickerOpen} onOpenChange={setPickerOpen}
        onPick={(t) => { setFormType(t); setFormOpen(true); }} />
      <ListingFormDialog open={formOpen} onOpenChange={setFormOpen} type={formType}
        onCreated={() => queryClient.invalidateQueries({ queryKey: ['master-listings'] })} />
    </div>
  );
});
ListingsList.displayName = 'ListingsList';

/* ── Earn Apps List with inline CRUD ── */
const EarnAppsList = memo(({ search }: { search: string }) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<any>(null);
  const [form, setForm] = useState({ name: '', description: '', logo_url: '', play_store_link: '', category: 'browser', meta_info: '' });

  const { data: apps = [], isLoading } = useQuery({
    queryKey: ['master-earn-apps'],
    staleTime: 30000,
    queryFn: async () => {
      const { data } = await supabase.from('earn_apps').select('*').order('created_at', { ascending: false });
      return data || [];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editingApp) {
        const { error } = await supabase.from('earn_apps').update({
          name: form.name, description: form.description, logo_url: form.logo_url || null,
          play_store_link: form.play_store_link || null, category: form.category, meta_info: form.meta_info || null,
        }).eq('id', editingApp.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('earn_apps').insert({
          name: form.name, description: form.description, logo_url: form.logo_url || null,
          play_store_link: form.play_store_link || null, category: form.category, meta_info: form.meta_info || null,
          created_by: user!.id, is_active: true,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(editingApp ? 'App updated' : 'App created');
      queryClient.invalidateQueries({ queryKey: ['master-earn-apps'] });
      queryClient.invalidateQueries({ queryKey: ['master-stats'] });
      setDialogOpen(false); resetForm();
    },
    onError: () => toast.error('Failed to save'),
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const { error } = await supabase.from('earn_apps').update({ is_active: active }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_, { active }) => {
      toast.success(active ? 'App is now live' : 'App is now hidden');
      queryClient.invalidateQueries({ queryKey: ['master-earn-apps'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('earn_apps').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('App deleted');
      queryClient.invalidateQueries({ queryKey: ['master-earn-apps'] });
      queryClient.invalidateQueries({ queryKey: ['master-stats'] });
    },
  });

  const resetForm = () => { setForm({ name: '', description: '', logo_url: '', play_store_link: '', category: 'browser', meta_info: '' }); setEditingApp(null); };
  const openEdit = (app: any) => { setEditingApp(app); setForm({ name: app.name, description: app.description || '', logo_url: app.logo_url || '', play_store_link: app.play_store_link || '', category: app.category, meta_info: app.meta_info || '' }); setDialogOpen(true); };
  const openCreate = () => { resetForm(); setDialogOpen(true); };

  const filtered = apps.filter(a => a.name.toLowerCase().includes(search.toLowerCase()) || (a.description || '').toLowerCase().includes(search.toLowerCase()));
  if (isLoading) return <SkeletonList />;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">{filtered.length} apps</p>
        <Button size="sm" onClick={openCreate} className="text-xs h-7 gap-1"><Plus className="w-3 h-3" /> Add App</Button>
      </div>
      {filtered.map(app => (
        <Card key={app.id} className={!app.is_active ? 'opacity-60' : ''}>
          <CardContent className="p-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center overflow-hidden shrink-0">
                {app.logo_url ? <img src={app.logo_url} className="w-10 h-10 object-cover rounded-lg" alt="" /> : <Coins className="w-5 h-5 text-accent" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{app.name}</p>
                <p className="text-[10px] text-muted-foreground truncate">{app.description || '—'}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <Badge variant="secondary" className="text-[9px]">{app.category}</Badge>
                  {app.is_active ? <Badge className="text-[9px] bg-accent/10 text-accent border-0">Live</Badge> : <Badge variant="destructive" className="text-[9px]">Hidden</Badge>}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Switch checked={app.is_active ?? false} onCheckedChange={(checked) => toggleMutation.mutate({ id: app.id, active: checked })} />
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(app)}><Edit2 className="w-3 h-3" /></Button>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => { if (confirm('Delete this app?')) deleteMutation.mutate(app.id); }}><Trash2 className="w-3 h-3" /></Button>
                {app.play_store_link && <a href={app.play_store_link} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-3.5 h-3.5 text-muted-foreground" /></a>}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
      {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No apps found</p>}

      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) resetForm(); setDialogOpen(open); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{editingApp ? 'Edit App' : 'Add New App'}</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div><Label>App Name *</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g., JumpTask" className="mt-1" /></div>
            <div><Label>Description</Label><Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Short description" className="mt-1" /></div>
            <div>
              <Label>App Logo</Label>
              {form.logo_url && <img src={form.logo_url} alt="" className="w-12 h-12 rounded-lg object-cover mt-1 mb-1" />}
              <input type="file" accept="image/*" className="mt-1 text-xs" onChange={async (e) => {
                const file = e.target.files?.[0]; if (!file) return;
                const ext = file.name.split('.').pop();
                const path = `earn-logos/${Date.now()}.${ext}`;
                const { error } = await supabase.storage.from('library-images').upload(path, file);
                if (error) { toast.error('Upload failed'); return; }
                const { data: urlData } = supabase.storage.from('library-images').getPublicUrl(path);
                setForm({ ...form, logo_url: urlData.publicUrl });
                toast.success('Logo uploaded!');
              }} />
            </div>
            <div><Label>Play Store / Link</Label><Input value={form.play_store_link} onChange={e => setForm({ ...form, play_store_link: e.target.value })} placeholder="https://..." className="mt-1" /></div>
            <div>
              <Label>Category</Label>
              <Select value={form.category} onValueChange={v => setForm({ ...form, category: v })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="browser">Browser</SelectItem>
                  <SelectItem value="apk">APK</SelectItem>
                  <SelectItem value="18+">18+</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Meta Info</Label><Input value={form.meta_info} onChange={e => setForm({ ...form, meta_info: e.target.value })} placeholder="Extra info" className="mt-1" /></div>
            <Button className="w-full" onClick={() => saveMutation.mutate()} disabled={!form.name || saveMutation.isPending}>
              {saveMutation.isPending ? 'Saving...' : editingApp ? 'Update App' : 'Create App'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
});
EarnAppsList.displayName = 'EarnAppsList';

/* ── Reviews List ── */
/* ── Feedback inbox: real-time student + admin feedback, with reply chat ── */
type FeedbackFilter = 'all' | 'bug' | 'idea' | 'praise' | 'review' | 'other';
const ReviewsList = memo(({ search }: { search: string }) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [filter, setFilter] = useState<FeedbackFilter>('all');
  const [innerSearch, setInnerSearch] = useState('');
  const [openThread, setOpenThread] = useState<any | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  const { data: feedback = [], isLoading } = useQuery({
    queryKey: ['master-feedback'],
    staleTime: 10000,
    queryFn: async () => {
      const { data } = await supabase
        .from('community_messages')
        .select('*')
        .in('type', ['feedback', 'review'])
        .order('created_at', { ascending: false })
        .limit(500);
      return data || [];
    },
  });

  const userIds = Array.from(new Set(feedback.map((f: any) => f.user_id).filter(Boolean)));
  const { data: authors = [] } = useQuery({
    queryKey: ['feedback-authors', userIds.join(',')],
    enabled: userIds.length > 0,
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('user_id, username, display_name, avatar_url, admin_status').in('user_id', userIds);
      return data || [];
    },
  });
  const authorByUid = new Map(authors.map((a: any) => [a.user_id, a]));

  // Replies sent from master admin (used to mark threads as "replied")
  const { data: sentReplies = [] } = useQuery({
    queryKey: ['master-feedback-replies', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from('messages')
        .select('id, receiver_id, text, created_at')
        .eq('sender_id', user!.id)
        .order('created_at', { ascending: false })
        .limit(500);
      return (data || []).filter((m) => (m.text || '').startsWith('[REPLY]'));
    },
  });
  const repliedByUser = new Set(sentReplies.map((r: any) => r.receiver_id));

  useEffect(() => {
    const channel = supabase
      .channel('master-feedback')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'community_messages' }, () => {
        queryClient.invalidateQueries({ queryKey: ['master-feedback'] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [queryClient]);

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('community_messages').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success('Marked resolved & removed'); queryClient.invalidateQueries({ queryKey: ['master-feedback'] }); setOpenThread(null); },
  });

  const inferCategory = (text: string, type: string): FeedbackFilter => {
    if (type === 'review') return 'review';
    const t = (text || '').toLowerCase();
    if (/bug|error|crash|broken|not work/.test(t)) return 'bug';
    if (/idea|suggest|feature|wish|could you/.test(t)) return 'idea';
    if (/love|great|amazing|thank|awesome|helpful/.test(t)) return 'praise';
    return 'other';
  };

  const filtered = feedback.filter((f: any) => {
    const author: any = authorByUid.get(f.user_id);
    const term = (search || innerSearch || '').toLowerCase().trim();
    const searchMatch = !term ||
      (f.content || '').toLowerCase().includes(term) ||
      (author?.username || '').toLowerCase().includes(term) ||
      (author?.display_name || '').toLowerCase().includes(term);
    const cat = inferCategory(f.content, f.type);
    const filterMatch = filter === 'all' || cat === filter;
    return searchMatch && filterMatch;
  });

  const sendReply = async () => {
    if (!user || !openThread || !replyText.trim()) return;
    setSending(true);
    try {
      const text = `[REPLY] ${replyText.trim()}`;
      const { error: mErr } = await supabase.from('messages').insert({
        sender_id: user.id,
        receiver_id: openThread.user_id,
        text,
      });
      if (mErr) throw mErr;
      await supabase.from('notifications').insert({
        user_id: openThread.user_id,
        title: '💬 Reply from Navadhyay team',
        message: replyText.trim().slice(0, 140),
        type: 'feedback',
      });
      toast.success('Reply sent — student will see it live in My Tracker');
      setReplyText('');
      queryClient.invalidateQueries({ queryKey: ['master-feedback-replies', user.id] });
      queryClient.invalidateQueries({ queryKey: ['master-feedback-thread', openThread.user_id] });
    } catch (e: any) {
      toast.error(e.message || 'Could not send');
    } finally {
      setSending(false);
    }
  };

  if (isLoading) return <SkeletonList />;

  const filterChips: { key: FeedbackFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'bug', label: '🐛 Bug' },
    { key: 'idea', label: '💡 Idea' },
    { key: 'review', label: '⭐ Reviews' },
    { key: 'praise', label: '❤️ Praise' },
    { key: 'other', label: 'Other' },
  ];

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
        <Input
          placeholder="Search feedback or @username…"
          value={innerSearch}
          onChange={e => setInnerSearch(e.target.value)}
          className="h-9 text-xs pl-9"
        />
      </div>

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        {filterChips.map(c => (
          <button
            key={c.key}
            onClick={() => setFilter(c.key)}
            className={`px-3 h-7 text-[11px] rounded-full whitespace-nowrap transition-colors ${
              filter === c.key ? 'bg-accent text-accent-foreground font-semibold' : 'bg-muted text-muted-foreground hover:text-foreground'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">{filtered.length} {filtered.length === 1 ? 'message' : 'messages'} · live updates on · click any to open chat</p>

      {filtered.map((f: any) => {
        const author: any = authorByUid.get(f.user_id);
        const isAdmin = author?.admin_status === 'approved';
        const cat = inferCategory(f.content, f.type);
        const replied = repliedByUser.has(f.user_id);
        return (
          <Card key={f.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setOpenThread({ ...f, _author: author })}>
            <CardContent className="p-3">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center shrink-0 overflow-hidden">
                  {author?.avatar_url ? <img src={author.avatar_url} alt="" className="w-full h-full object-cover" /> : <span className="text-xs font-bold text-accent">{(author?.display_name || '?').charAt(0).toUpperCase()}</span>}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="text-sm font-medium text-foreground truncate">{author?.display_name || 'Anonymous'}</p>
                    {author?.username && <span className="text-[10px] text-muted-foreground">@{author.username}</span>}
                    <Badge variant={isAdmin ? 'default' : 'secondary'} className="text-[9px] h-4 px-1.5">{isAdmin ? 'Admin' : 'Student'}</Badge>
                    <Badge variant="outline" className="text-[9px] h-4 px-1.5 capitalize">{cat}</Badge>
                    {replied && <Badge className="text-[9px] h-4 px-1.5 bg-green-500/15 text-green-600 hover:bg-green-500/20">Replied</Badge>}
                  </div>
                  <p className="text-xs text-foreground mt-1 whitespace-pre-wrap break-words line-clamp-2">{f.content}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">{new Date(f.created_at).toLocaleString()}</p>
                </div>
                <MessageSquare className="w-4 h-4 text-muted-foreground shrink-0 mt-1" />
              </div>
            </CardContent>
          </Card>
        );
      })}
      {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No feedback yet ✨</p>}

      {/* ── Thread / reply dialog ── */}
      <Dialog open={!!openThread} onOpenChange={(o) => { if (!o) { setOpenThread(null); setReplyText(''); } }}>
        <DialogContent className="max-w-lg max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <MessageSquare className="w-4 h-4" />
              {openThread?._author?.display_name || 'Conversation'}
              {openThread?._author?.username && <span className="text-xs font-normal text-muted-foreground">@{openThread._author.username}</span>}
            </DialogTitle>
            <DialogDescription className="text-xs">Direct reply lands in the student's tracker + sends a 💬 notification.</DialogDescription>
          </DialogHeader>

          {openThread && <ThreadView feedback={openThread} masterId={user?.id} />}

          <div className="border-t border-border pt-3 mt-3 space-y-2">
            <Textarea
              placeholder="Type your reply to the student…"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              className="min-h-[80px] text-sm"
            />
            <div className="flex items-center justify-between gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => { if (openThread && confirm('Mark resolved & remove from inbox?')) deleteMutation.mutate(openThread.id); }}
              >
                <CheckCircle className="w-3.5 h-3.5 mr-1" /> Mark Resolved
              </Button>
              <Button size="sm" onClick={sendReply} disabled={sending || !replyText.trim()} className="gap-1.5">
                {sending ? <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                Send Reply
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
});
ReviewsList.displayName = 'ReviewsList';

/* Thread view — original feedback + all chat messages between master and user */
const ThreadView = memo(({ feedback, masterId }: { feedback: any; masterId?: string }) => {
  const { data: thread = [], isLoading } = useQuery({
    queryKey: ['master-feedback-thread', feedback.user_id],
    enabled: !!masterId && !!feedback.user_id,
    queryFn: async () => {
      const { data } = await supabase
        .from('messages')
        .select('id, text, created_at, sender_id, receiver_id')
        .or(`and(sender_id.eq.${masterId},receiver_id.eq.${feedback.user_id}),and(sender_id.eq.${feedback.user_id},receiver_id.eq.${masterId})`)
        .order('created_at', { ascending: true })
        .limit(200);
      return data || [];
    },
  });
  return (
    <div className="flex-1 overflow-y-auto space-y-2 -mx-2 px-2">
      <div className="p-3 rounded-lg bg-muted/50 text-sm whitespace-pre-wrap break-words">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase mb-1">Original {feedback.type}</p>
        {feedback.content}
        <p className="text-[10px] text-muted-foreground mt-1">{new Date(feedback.created_at).toLocaleString()}</p>
      </div>
      {isLoading ? (
        <p className="text-xs text-center text-muted-foreground py-2">Loading messages…</p>
      ) : thread.length === 0 ? (
        <p className="text-xs text-center text-muted-foreground py-2">No replies yet — be the first.</p>
      ) : (
        thread.map((m: any) => {
          const isMe = m.sender_id === masterId;
          return (
            <div key={m.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] p-2.5 rounded-2xl text-sm ${isMe ? 'bg-accent text-accent-foreground' : 'bg-muted text-foreground'}`}>
                <p className="whitespace-pre-wrap break-words">{m.text.replace(/^\[REPLY\]\s*/, '')}</p>
                <p className={`text-[9px] mt-1 ${isMe ? 'text-accent-foreground/70' : 'text-muted-foreground'}`}>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
});
ThreadView.displayName = 'ThreadView';


/* ── Coaching Centers Management (uses 4-step wizard) ── */
const CoachingList = memo(({ search, userId }: { search: string; userId: string }) => {
  const queryClient = useQueryClient();
  const [wizardOpen, setWizardOpen] = useState(false);
  const [filters, setFilters] = useState({ name: '', pin: '', city: '' });

  const { data: coaching = [], isLoading } = useQuery({
    queryKey: ['master-coaching'],
    staleTime: 30000,
    queryFn: async () => {
      const { data } = await supabase.from('libraries').select(LIBRARY_COLUMNS).eq('business_type', 'coaching').order('created_at', { ascending: false });
      return data || [];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('libraries').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Coaching center deleted');
      queryClient.invalidateQueries({ queryKey: ['master-coaching'] });
      queryClient.invalidateQueries({ queryKey: ['master-stats'] });
    },
    onError: () => toast.error('Failed to delete'),
  });

  const filtered = coaching.filter(c => {
    const searchMatch = c.name.toLowerCase().includes(search.toLowerCase()) || (c.address || '').toLowerCase().includes(search.toLowerCase());
    const nameMatch = !filters.name || c.name.toLowerCase().includes(filters.name.toLowerCase());
    const pinMatch = !filters.pin || (c.pin_code || '').includes(filters.pin);
    const cityMatch = !filters.city ||
      (c.city || '').toLowerCase().includes(filters.city.toLowerCase()) ||
      (c.address || '').toLowerCase().includes(filters.city.toLowerCase());
    return searchMatch && nameMatch && pinMatch && cityMatch;
  });

  if (isLoading) return <SkeletonList />;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">{filtered.length} coaching centers</p>
        <Button size="sm" onClick={() => setWizardOpen(true)} className="text-xs h-7 gap-1">
          <Plus className="w-3 h-3" /> Add Coaching Center
        </Button>
      </div>

      <ListingFilters name={filters.name} pin={filters.pin} city={filters.city} onChange={setFilters} />

      {filtered.map(c => (
        <Card key={c.id}>
          <CardContent className="p-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                <Settings className="w-5 h-5 text-accent" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-foreground truncate">{c.name}</p>
                  {c.is_verified && <Star className="w-3.5 h-3.5 fill-accent text-accent" />}
                </div>
                <p className="text-[10px] text-muted-foreground truncate">{c.address || 'No address'}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="secondary" className="text-[9px]">₹{c.monthly_rate}/mo</Badge>
                  <Badge variant="outline" className="text-[9px]">{c.total_seats} seats</Badge>
                  {c.pin_code && <span className="text-[10px] text-muted-foreground">PIN {c.pin_code}</span>}
                </div>
              </div>
              <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive shrink-0"
                onClick={() => { if (confirm(`Delete "${c.name}"?`)) deleteMutation.mutate(c.id); }}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
      {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No coaching centers found</p>}

      <AddListingWizard
        open={wizardOpen}
        onOpenChange={setWizardOpen}
        defaultCategory="coaching"
        onCreated={() => {
          queryClient.invalidateQueries({ queryKey: ['master-coaching'] });
          queryClient.invalidateQueries({ queryKey: ['master-listings'] });
          queryClient.invalidateQueries({ queryKey: ['master-stats'] });
        }}
      />
    </div>
  );
});
CoachingList.displayName = 'CoachingList';

/* ── Moderation Queue: only items the safety scanner flags reach here ── */
type ModTab = 'pending' | 'approved' | 'rejected';
const ModerationQueue = memo(({ search }: { search: string }) => {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<ModTab>('pending');
  const [innerSearch, setInnerSearch] = useState('');
  const [declineFor, setDeclineFor] = useState<{ table: 'listings' | 'libraries'; id: string; ownerId: string; title: string } | null>(null);
  const [reason, setReason] = useState('');

  // Pending = approval_status='pending' OR flagged=true (auto-flagged content awaiting review)
  // Approved/Rejected = exact status match, last 30 days
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const { data: listings = [], isLoading: l1 } = useQuery({
    queryKey: ['mod-listings', tab],
    queryFn: async () => {
      if (tab === 'pending') {
        const { data } = await supabase.from('listings').select(LISTING_COLUMNS).or('approval_status.eq.pending,flagged.eq.true').order('created_at', { ascending: false });
        return data || [];
      }
      const { data } = await supabase.from('listings').select(LISTING_COLUMNS).eq('approval_status', tab).gte('created_at', since).order('created_at', { ascending: false });
      return data || [];
    },
  });
  const { data: libraries = [], isLoading: l2 } = useQuery({
    queryKey: ['mod-libraries', tab],
    queryFn: async () => {
      if (tab === 'pending') {
        const { data } = await supabase.from('libraries').select(LIBRARY_COLUMNS).or('approval_status.eq.pending,flagged.eq.true').order('created_at', { ascending: false });
        return data || [];
      }
      const { data } = await supabase.from('libraries').select(LIBRARY_COLUMNS).eq('approval_status', tab).gte('created_at', since).order('created_at', { ascending: false });
      return data || [];
    },
  });

  // Owner profile lookup for username search
  const ownerIds = Array.from(new Set([
    ...listings.map((x: any) => x.user_id),
    ...libraries.map((x: any) => x.admin_id),
  ].filter(Boolean)));
  const { data: owners = [] } = useQuery({
    queryKey: ['mod-owners', ownerIds.join(',')],
    enabled: ownerIds.length > 0,
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('user_id, username, display_name').in('user_id', ownerIds);
      return data || [];
    },
  });
  const ownerByUid = new Map(owners.map((o: any) => [o.user_id, o]));

  const approve = useMutation({
    mutationFn: async ({ table, id, ownerId, title }: { table: 'listings' | 'libraries'; id: string; ownerId: string; title: string }) => {
      const { error } = await (supabase.from(table) as any).update({ approval_status: 'approved', flagged: false, rejection_reason: null }).eq('id', id);
      if (error) throw error;
      await supabase.from('notifications').insert({ user_id: ownerId, title: 'Listing approved ✅', message: `"${title}" is now live.`, type: 'success' });
    },
    onSuccess: () => {
      toast.success('Approved');
      queryClient.invalidateQueries({ queryKey: ['mod-listings'] });
      queryClient.invalidateQueries({ queryKey: ['mod-libraries'] });
    },
    onError: () => toast.error('Failed'),
  });

  const decline = useMutation({
    mutationFn: async () => {
      if (!declineFor || !reason.trim()) throw new Error('Pick a reason');
      // Notify owner first (before delete) so they keep the rejection record
      await supabase.from('notifications').insert({
        user_id: declineFor.ownerId,
        title: 'Listing declined ❌',
        message: `"${declineFor.title}" was declined: ${reason}`,
        type: 'error',
      });
      // Permanently delete — Rejected items shouldn't linger in the queue
      const { error } = await (supabase.from(declineFor.table) as any).delete().eq('id', declineFor.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Declined & removed');
      setDeclineFor(null); setReason('');
      queryClient.invalidateQueries({ queryKey: ['mod-listings'] });
      queryClient.invalidateQueries({ queryKey: ['mod-libraries'] });
      queryClient.invalidateQueries({ queryKey: ['master-stats'] });
    },
    onError: (e: any) => toast.error(e.message || 'Failed'),
  });

  // Bulk-clear any leftover rejected rows from previous flow
  const clearRejected = useMutation({
    mutationFn: async () => {
      await Promise.all([
        supabase.from('listings').delete().eq('approval_status', 'rejected'),
        supabase.from('libraries').delete().eq('approval_status', 'rejected'),
      ]);
    },
    onSuccess: () => {
      toast.success('All rejected items cleared');
      queryClient.invalidateQueries({ queryKey: ['mod-listings'] });
      queryClient.invalidateQueries({ queryKey: ['mod-libraries'] });
    },
  });

  const removeMut = useMutation({
    mutationFn: async ({ table, id }: { table: 'listings' | 'libraries'; id: string }) => {
      const { error } = await (supabase.from(table) as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Deleted');
      queryClient.invalidateQueries({ queryKey: ['mod-listings'] });
      queryClient.invalidateQueries({ queryKey: ['mod-libraries'] });
    },
    onError: () => toast.error('Failed to delete'),
  });

  const items = [
    ...listings.map((x: any) => ({ ...x, _table: 'listings' as const, _title: x.title, _owner: x.user_id, _img: x.image_url || x.image_urls?.[0], _code: x.access_code })),
    ...libraries.map((x: any) => ({ ...x, _table: 'libraries' as const, _title: x.name, _owner: x.admin_id, _img: x.logo_url || x.images?.[0], _code: '' })),
  ].filter((x: any) => {
    const term = (search || innerSearch || '').toLowerCase().trim();
    if (!term) return true;
    const owner: any = ownerByUid.get(x._owner);
    return (
      x._title?.toLowerCase().includes(term) ||
      (x.description || x.about || '').toLowerCase().includes(term) ||
      (x._code || '').toLowerCase().includes(term) ||
      (owner?.username || '').toLowerCase().includes(term) ||
      (owner?.display_name || '').toLowerCase().includes(term)
    );
  });

  if (l1 || l2) return <SkeletonList />;

  const reasons = ['Illegal', '18+ / Adult', 'Alcohol', 'Drugs', 'Pornography', 'Spam', 'Other'];
  const tabs: { key: ModTab; label: string }[] = [
    { key: 'pending', label: 'Pending' },
    { key: 'approved', label: 'Approved' },
    { key: 'rejected', label: 'Rejected' },
  ];

  return (
    <div className="space-y-3">
      {/* Tab pills */}
      <div className="inline-flex bg-muted rounded-full p-0.5">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3.5 h-8 text-xs rounded-full transition-colors ${
              tab === t.key ? 'bg-background text-foreground shadow-xs font-semibold' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
        <Input
          placeholder="Search title, description, code, or @username…"
          value={innerSearch}
          onChange={e => setInnerSearch(e.target.value)}
          className="h-9 text-xs pl-9"
        />
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="text-xs text-muted-foreground">
          {items.length} {tab} {tab === 'pending' && '— only flagged or risky content shows up here'}
        </p>
        {tab === 'rejected' && items.length > 0 && (
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs gap-1 text-destructive border-destructive/30 hover:bg-destructive/10"
            onClick={() => { if (confirm(`Permanently delete all ${items.length} rejected items?`)) clearRejected.mutate(); }}
          >
            <Trash2 className="w-3 h-3" /> Clear all rejected
          </Button>
        )}
      </div>

      {items.length === 0 && (
        <div className="text-center py-10">
          <p className="text-sm text-muted-foreground">All clear ✨</p>
          {tab === 'pending' && <p className="text-[11px] text-muted-foreground mt-1">Safe content auto-publishes. Only the safety scanner sends items here.</p>}
        </div>
      )}

      {items.map((x: any) => {
        const owner: any = ownerByUid.get(x._owner);
        return (
          <Card key={`${x._table}-${x.id}`} className={x.flagged ? 'border-destructive/40' : ''}>
            <CardContent className="p-3 flex gap-3">
              {x._img && <img src={x._img} alt="" className="w-20 h-20 rounded-lg object-cover shrink-0" />}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <Badge variant="outline" className="text-[10px]">{x._table === 'listings' ? x.type : x.business_type}</Badge>
                  {x._table === 'listings' && (x.type === '18+' || (Array.isArray(x.tags) && (x.tags.includes('18+') || x.tags.includes('adult')))) && (
                    <Badge className="text-[10px] bg-red-600 hover:bg-red-600 text-white border-0">🔞 18+</Badge>
                  )}
                  {x.flagged && <Badge variant="destructive" className="text-[10px] gap-1"><Flag className="w-2.5 h-2.5" /> Flagged</Badge>}
                  {x._code && <span className="text-[10px] font-mono text-accent bg-accent/10 px-1.5 py-0.5 rounded">{x._code}</span>}
                  {owner?.username && <span className="text-[10px] text-muted-foreground">@{owner.username}</span>}
                </div>
                <p className="font-semibold text-sm text-foreground truncate">{x._title}</p>
                <p className="text-xs text-muted-foreground line-clamp-2">{x.description || x.about || '—'}</p>
                {x.flag_reason && <p className="text-[10px] text-destructive mt-1">⚠️ {x.flag_reason}</p>}
                {x.rejection_reason && <p className="text-[10px] text-destructive mt-1">❌ {x.rejection_reason}</p>}
                <div className="flex gap-2 mt-2 flex-wrap">
                  {tab !== 'approved' && (
                    <Button size="sm" className="h-7 text-xs gap-1 bg-green-600 hover:bg-green-700" onClick={() => approve.mutate({ table: x._table, id: x.id, ownerId: x._owner, title: x._title })}>
                      <CheckCircle className="w-3 h-3" /> Approve
                    </Button>
                  )}
                  {tab !== 'rejected' && (
                    <Button size="sm" variant="destructive" className="h-7 text-xs gap-1" onClick={() => setDeclineFor({ table: x._table, id: x.id, ownerId: x._owner, title: x._title })}>
                      <XIcon className="w-3 h-3" /> Reject
                    </Button>
                  )}
                  <Button size="sm" variant="outline" className="h-7 text-xs gap-1 text-destructive border-destructive/30 hover:bg-destructive/10" onClick={() => {
                    if (confirm(`Permanently delete "${x._title}"?`)) removeMut.mutate({ table: x._table, id: x.id });
                  }}>
                    <Trash2 className="w-3 h-3" /> Delete
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}

      <Dialog open={!!declineFor} onOpenChange={(o) => { if (!o) { setDeclineFor(null); setReason(''); } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Decline listing</DialogTitle></DialogHeader>
          <DialogDescription>Pick a reason — owner will be notified.</DialogDescription>
          <div className="space-y-2">
            {reasons.map(r => (
              <button key={r} onClick={() => setReason(r)} className={`w-full text-left px-3 py-2 rounded-lg text-sm ${reason === r ? 'bg-accent/10 text-accent border border-accent' : 'bg-muted'}`}>
                {r}
              </button>
            ))}
            {reason === 'Other' && <Input placeholder="Type reason" value={reason === 'Other' ? '' : reason} onChange={(e) => setReason(e.target.value)} />}
            <Button className="w-full" variant="destructive" onClick={() => decline.mutate()} disabled={!reason || decline.isPending}>
              {decline.isPending ? 'Declining...' : 'Confirm decline'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
});
ModerationQueue.displayName = 'ModerationQueue';

/* ── Admin Approvals — clean Name+Email row, slide toggle, ⭐ verified, filters ── */
const AdminApprovalsList = memo(({ search }: { search: string }) => {
  const queryClient = useQueryClient();
  const [nameFilter, setNameFilter] = useState('');
  const [posFilter, setPosFilter] = useState('');
  type StatusChip = 'all' | 'pending' | 'approved' | 'verified' | 'coaching' | 'pg' | 'hostel';
  const [statusChip, setStatusChip] = useState<StatusChip>('all');

  // Pull library/listing summaries so we can filter by business type chips.
  const { data: typesByAdmin = {} } = useQuery({
    queryKey: ['admin-approvals-types'],
    staleTime: 60000,
    queryFn: async () => {
      const [libs, lst] = await Promise.all([
        supabase.from('libraries').select('admin_id, business_type'),
        supabase.from('listings').select('user_id, type'),
      ]);
      const map: Record<string, Set<string>> = {};
      (libs.data || []).forEach((l: any) => {
        if (!l.admin_id) return;
        (map[l.admin_id] = map[l.admin_id] || new Set()).add((l.business_type || '').toLowerCase());
      });
      (lst.data || []).forEach((l: any) => {
        if (!l.user_id) return;
        (map[l.user_id] = map[l.user_id] || new Set()).add((l.type || '').toLowerCase());
      });
      return Object.fromEntries(Object.entries(map).map(([k, v]) => [k, Array.from(v)])) as Record<string, string[]>;
    },
  });

  const { data: pending = [], isLoading } = useQuery({
    queryKey: ['admin-approvals'],
    queryFn: async () => {
      const { data: roles } = await supabase.from('user_roles').select('user_id').eq('role', 'admin');
      if (!roles?.length) return [];
      const ids = roles.map(r => r.user_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('*')
        .in('user_id', ids)
        .in('admin_status', ['pending', 'approved']);
      // Pull email separately via auth lookup is restricted; rely on display_name + username
      return profiles || [];
    },
  });

  const decide = useMutation({
    mutationFn: async ({ userId, status }: { userId: string; status: 'approved' | 'rejected' }) => {
      const { error } = await (supabase.rpc as any)('master_decide_admin', { _user_id: userId, _status: status });
      if (error) throw error;
      if (status === 'approved') {
        // Grant the admin role via the master-admin-only insert policy.
        const { data: existing } = await supabase.from('user_roles').select('id').eq('user_id', userId).eq('role', 'admin').maybeSingle();
        if (!existing) {
          await supabase.from('user_roles').insert({ user_id: userId, role: 'admin' });
        }
      }
      await supabase.from('notifications').insert({
        user_id: userId,
        title: status === 'approved' ? 'Welcome aboard! 🎉' : 'Account declined',
        message: status === 'approved' ? 'Your admin account is approved. You can now create listings.' : 'Your admin account was not approved. Contact support.',
        type: status === 'approved' ? 'success' : 'error',
      });
    },
    onSuccess: () => {
      toast.success('Done');
      queryClient.invalidateQueries({ queryKey: ['admin-approvals'] });
      queryClient.invalidateQueries({ queryKey: ['pending-admin-count'] });
    },
    onError: () => toast.error('Failed'),
  });

  const filtered = pending.filter((p: any) => {
    const sLower = search.toLowerCase();
    const searchMatch = !search ||
      (p.display_name || '').toLowerCase().includes(sLower) ||
      (p.username || '').toLowerCase().includes(sLower);
    const nameMatch = !nameFilter || (p.display_name || '').toLowerCase().includes(nameFilter.toLowerCase());
    const posMatch = !posFilter ||
      (p.education_level || '').toLowerCase().includes(posFilter.toLowerCase()) ||
      (p.course || '').toLowerCase().includes(posFilter.toLowerCase());
    const types = typesByAdmin[p.user_id] || [];
    const chipMatch =
      statusChip === 'all' ||
      (statusChip === 'pending' && p.admin_status === 'pending') ||
      (statusChip === 'approved' && p.admin_status === 'approved') ||
      (statusChip === 'verified' && !!p.is_verified) ||
      (statusChip === 'coaching' && (types.includes('coaching') || types.includes('school'))) ||
      (statusChip === 'pg' && types.includes('pg')) ||
      (statusChip === 'hostel' && types.includes('hostel'));
    return searchMatch && nameMatch && posMatch && chipMatch;
  });

  if (isLoading) return <SkeletonList />;

  const chips: { key: StatusChip; label: string }[] = [
    { key: 'all', label: 'All requests' },
    { key: 'pending', label: 'Pending' },
    { key: 'approved', label: 'Approved' },
    { key: 'verified', label: '⭐ Verified' },
    { key: 'coaching', label: 'Coaching' },
    { key: 'pg', label: 'PG' },
    { key: 'hostel', label: 'Hostel' },
  ];

  return (
    <div className="space-y-3">
      {/* Status chips */}
      <div className="flex gap-1.5 flex-wrap">
        {chips.map(c => (
          <button
            key={c.key}
            onClick={() => setStatusChip(c.key)}
            className={`px-3 h-8 text-[11px] rounded-full border transition-colors ${
              statusChip === c.key
                ? 'border-accent bg-accent text-accent-foreground font-semibold'
                : 'border-border bg-background text-muted-foreground hover:border-accent/40'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>
      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <Input placeholder="Filter by name…" value={nameFilter} onChange={e => setNameFilter(e.target.value)} className="h-8 text-xs w-44" />
        <Input placeholder="Filter by position/role…" value={posFilter} onChange={e => setPosFilter(e.target.value)} className="h-8 text-xs w-44" />
        {(nameFilter || posFilter || statusChip !== 'all') && (
          <Button variant="ghost" size="sm" className="text-xs h-8" onClick={() => { setNameFilter(''); setPosFilter(''); setStatusChip('all'); }}>Clear</Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{filtered.length} admin request(s)</p>
      {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No admin requests ✨</p>}
      {filtered.map((p: any) => {
        const isApproved = p.admin_status === 'approved';
        return (
          <Card key={p.id}>
            <CardContent className="p-3 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary shrink-0">
                {(p.display_name || p.username || '?').charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="font-semibold text-sm text-foreground truncate">{p.display_name || 'Unnamed'}</p>
                  {isApproved && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-accent bg-accent/10 px-1.5 py-0.5 rounded-full">
                      <Star className="w-2.5 h-2.5 fill-accent" /> Verified
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground truncate">@{p.username || '—'}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <label className="flex items-center gap-1.5 text-[10px] text-muted-foreground cursor-pointer">
                  <Switch
                    checked={isApproved}
                    onCheckedChange={(checked) => decide.mutate({ userId: p.user_id, status: checked ? 'approved' : 'rejected' })}
                  />
                  {isApproved ? 'Verified' : 'Verify'}
                </label>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
});
AdminApprovalsList.displayName = 'AdminApprovalsList';

/* ── Workspace Panel — full link-generator + approve/reject across all libraries ── */
const MASTER_ROLE_META: Record<string, { label: string; color: string }> = {
  admin: { label: 'Admin', color: 'text-accent' },
  staff: { label: 'Staff', color: 'text-blue-600' },
  viewer: { label: 'Viewer', color: 'text-muted-foreground' },
};

const generateInviteCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
};

const WorkspacePanel = memo(() => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [targetLibrary, setTargetLibrary] = useState<string>('');
  const [targetRole, setTargetRole] = useState<string>('staff');
  const [generating, setGenerating] = useState(false);

  const { data: libraries = [] } = useQuery({
    queryKey: ['master-workspace-libraries'],
    staleTime: 60000,
    queryFn: async () => {
      const { data } = await supabase.from('libraries').select('id, name, admin_id').order('name');
      return data || [];
    },
  });

  const { data: members = [], isLoading } = useQuery({
    queryKey: ['master-workspace-members'],
    queryFn: async () => {
      const { data } = await supabase.from('workspace_members' as any).select('*').order('created_at', { ascending: false });
      return data || [];
    },
  });

  useEffect(() => {
    const ch = supabase
      .channel('master-workspace-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'workspace_members' }, () => {
        queryClient.invalidateQueries({ queryKey: ['master-workspace-members'] });
        queryClient.invalidateQueries({ queryKey: ['master-workspace-count'] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [queryClient]);

  const libMap = new Map((libraries as any[]).map((l) => [l.id, l]));

  const generateLink = useMutation({
    mutationFn: async () => {
      if (!targetLibrary) throw new Error('Pick a library');
      const lib: any = libMap.get(targetLibrary);
      if (!lib) throw new Error('Library not found');
      const code = generateInviteCode();
      const { error } = await supabase.from('workspace_members' as any).insert({
        library_id: targetLibrary,
        owner_id: lib.admin_id || user?.id,
        invited_email: null,
        invite_code: code,
        role: targetRole,
        status: 'pending',
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Invite link created!');
      queryClient.invalidateQueries({ queryKey: ['master-workspace-members'] });
    },
    onError: (e: any) => toast.error(e?.message || 'Failed to create link'),
  });

  const approveMutation = useMutation({
    mutationFn: async (m: any) => {
      const { error } = await supabase.from('workspace_members' as any).update({
        status: 'active',
        role: m.requested_role || m.role,
        accepted_at: new Date().toISOString(),
      }).eq('id', m.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Member approved ✅');
      queryClient.invalidateQueries({ queryKey: ['master-workspace-members'] });
    },
    onError: (e: any) => toast.error(e?.message || 'Failed'),
  });

  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('workspace_members' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Removed');
      queryClient.invalidateQueries({ queryKey: ['master-workspace-members'] });
    },
  });

  const handleGenerate = async () => {
    setGenerating(true);
    try { await generateLink.mutateAsync(); } finally { setGenerating(false); }
  };

  const inviteUrl = (code: string) => `${window.location.origin}/join/${code}`;
  const copyLink = (code: string) => { navigator.clipboard.writeText(inviteUrl(code)); toast.success('Link copied!'); };
  const shareLink = async (code: string, role: string, libName?: string) => {
    const url = inviteUrl(code);
    const text = `Join ${libName || 'our team'} on Navadhyay as ${role}: ${url}`;
    if (navigator.share) { try { await navigator.share({ title: 'Join workspace', text, url }); } catch {} }
    else { window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank'); }
  };

  const linkInvites = (members as any[]).filter((m) => m.invite_code);
  const emailInvites = (members as any[]).filter((m) => !m.invite_code);
  const active = (members as any[]).filter((m) => m.status === 'active').length;
  const pending = (members as any[]).length - active;

  if (isLoading) return <SkeletonList />;

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="flex gap-2">
        <Card className="flex-1"><CardContent className="p-3"><p className="text-[10px] text-muted-foreground">Active</p><p className="text-lg font-bold text-foreground">{active}</p></CardContent></Card>
        <Card className="flex-1"><CardContent className="p-3"><p className="text-[10px] text-muted-foreground">Pending</p><p className="text-lg font-bold text-foreground">{pending}</p></CardContent></Card>
        <Card className="flex-1"><CardContent className="p-3"><p className="text-[10px] text-muted-foreground">Total</p><p className="text-lg font-bold text-foreground">{members.length}</p></CardContent></Card>
      </div>

      {/* Generator */}
      <Card className="border-accent/20 bg-gradient-to-br from-accent/5 to-primary/5">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-accent" />
            <p className="text-sm font-semibold text-foreground">Generate invite link for any library</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <Select value={targetLibrary} onValueChange={setTargetLibrary}>
              <SelectTrigger className="text-xs"><SelectValue placeholder="Pick library…" /></SelectTrigger>
              <SelectContent>
                {(libraries as any[]).map((l) => (
                  <SelectItem key={l.id} value={l.id} className="text-xs">{l.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={targetRole} onValueChange={setTargetRole}>
              <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="staff">Staff</SelectItem>
                <SelectItem value="viewer">Viewer</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={handleGenerate} disabled={generating || !targetLibrary} className="gap-2">
              {generating ? <span className="animate-pulse">…</span> : <><Plus className="w-4 h-4" /> Create link</>}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Link cards */}
      {linkInvites.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Shareable invite links</p>
          {linkInvites.map((m: any) => {
            const meta = MASTER_ROLE_META[m.requested_role || m.role] || MASTER_ROLE_META["staff"];
            const lib: any = libMap.get(m.library_id);
            const url = inviteUrl(m.invite_code);
            const isClaimed = !!m.invited_user_id;
            const isApproved = m.status === 'active';
            return (
              <Card key={m.id} className="border-accent/20">
                <CardContent className="p-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
                      <KeyRound className="w-5 h-5 text-accent" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <code className="text-xs font-mono px-2 py-0.5 rounded bg-muted text-foreground tracking-wider">{m.invite_code}</code>
                        <Badge variant="outline" className={`text-[10px] capitalize ${meta.color}`}>{meta.label}</Badge>
                        {isApproved ? (
                          <Badge className="text-[10px] bg-green-500/15 text-green-700 dark:text-green-400 border-0">● Approved</Badge>
                        ) : isClaimed ? (
                          <Badge variant="outline" className="text-[10px] border-amber-500 text-amber-700 dark:text-amber-400">⏳ Awaiting</Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px]">Open</Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate mt-1">
                        <b>{lib?.name || 'Library'}</b> · {url}
                      </p>
                      {isClaimed && (
                        <div className="mt-2 p-2 rounded-lg bg-muted/50 text-xs">
                          <p className="font-medium text-foreground">{m.requested_name || 'Someone'} requested access</p>
                          {m.requested_phone && <p className="text-[11px] text-muted-foreground">📞 {m.requested_phone}</p>}
                          {!isApproved && (
                            <div className="flex gap-2 mt-2">
                              <Button size="sm" className="h-7 text-[11px] gap-1" onClick={() => approveMutation.mutate(m)}>
                                <CheckCircle className="w-3 h-3" /> Approve
                              </Button>
                              <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1 text-destructive border-destructive/30"
                                onClick={() => removeMutation.mutate(m.id)}>
                                <XIcon className="w-3 h-3" /> Reject
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3 flex-wrap">
                    <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs" onClick={() => copyLink(m.invite_code)}>
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </Button>
                    <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs" onClick={() => shareLink(m.invite_code, m.role, lib?.name)}>
                      <Share2 className="w-3.5 h-3.5" /> Share
                    </Button>
                    <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-xs text-destructive ml-auto"
                      onClick={() => { if (confirm('Revoke this link?')) removeMutation.mutate(m.id); }}>
                      <Trash2 className="w-3.5 h-3.5" /> Revoke
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Email invites */}
      {emailInvites.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Email invites & members</p>
          {emailInvites.map((m: any) => {
            const lib: any = libMap.get(m.library_id);
            return (
              <Card key={m.id}>
                <CardContent className="p-3 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-xs font-bold text-accent shrink-0">
                    {(m.invited_email || '?').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{m.invited_email}</p>
                    <p className="text-[10px] text-muted-foreground capitalize truncate">{m.role} · {lib?.name || '—'} · {m.status}</p>
                  </div>
                  <Badge variant={m.status === 'active' ? 'default' : 'outline'} className="text-[9px]">
                    {m.status === 'active' ? '● Active' : '○ Pending'}
                  </Badge>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive"
                    onClick={() => { if (confirm('Remove this member?')) removeMutation.mutate(m.id); }}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {members.length === 0 && (
        <p className="text-center text-sm text-muted-foreground py-8">No workspace members yet — generate an invite link above</p>
      )}
    </div>
  );
});
WorkspacePanel.displayName = 'WorkspacePanel';

/* ── Settings Panel (access code) ── */
const SettingsPanel = memo(() => {
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');

  const { data } = useQuery({
    queryKey: ['app-settings'],
    queryFn: async () => {
      const { data } = await supabase.from('app_settings').select('*').limit(1).maybeSingle();
      return data;
    },
  });

  useEffect(() => { if (data?.admin_access_code) setCode(data.admin_access_code); }, [data]);

  const save = useMutation({
    mutationFn: async (newCode: string | null) => {
      if (data?.id) {
        const { error } = await supabase.from('app_settings').update({ admin_access_code: newCode } as any).eq('id', data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('app_settings').insert({ admin_access_code: newCode } as any);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success('Saved');
      queryClient.invalidateQueries({ queryKey: ['app-settings'] });
    },
    onError: () => toast.error('Failed to save'),
  });

  const rotate = () => {
    const fresh = String(Math.floor(100000 + Math.random() * 900000));
    setCode(fresh);
    save.mutate(fresh);
  };

  return (
    <div className="max-w-md space-y-4">
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-accent" />
            <h3 className="text-sm font-semibold text-foreground">Admin Access Code</h3>
          </div>
          <p className="text-xs text-muted-foreground">
            New admins must enter this 6-digit code during signup to be auto-approved. Leave blank for manual approval only.
          </p>
          <Input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="6-digit code" className="font-mono tracking-widest text-center text-lg" />
          <div className="flex gap-2">
            <Button className="flex-1" onClick={() => save.mutate(code || null)} disabled={save.isPending}>Save</Button>
            <Button variant="outline" onClick={rotate} disabled={save.isPending}>Rotate 🔄</Button>
            <Button variant="ghost" className="text-destructive" onClick={() => { setCode(''); save.mutate(null); }} disabled={save.isPending}>Clear</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
});
SettingsPanel.displayName = 'SettingsPanel';

/* ── Skeleton ── */
const SkeletonList = memo(() => (
  <div className="space-y-3">
    {Array.from({ length: 3 }).map((_, i) => (
      <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />
    ))}
  </div>
));
SkeletonList.displayName = 'SkeletonList';

export default MasterAdmin;
