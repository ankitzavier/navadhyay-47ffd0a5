import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useIsMobile } from '@/hooks/use-mobile';
import {
  Users, GraduationCap, Shield, Search, BookOpen, Coins, Ban, CheckCircle, Star,
  ExternalLink, LogOut, Plus, Edit2, Trash2, MessageSquare, ClipboardList, Settings, MoreHorizontal, Eye,
} from 'lucide-react';
import { toast } from 'sonner';

const MASTER_EMAIL = 'ankitzavier@gmail.com';

type TabKey = 'students' | 'admins' | 'listings' | 'earn-apps' | 'reviews' | 'more';

const sidebarItems: { key: TabKey; label: string; icon: any }[] = [
  { key: 'students', label: 'Students', icon: GraduationCap },
  { key: 'admins', label: 'Admins', icon: BookOpen },
  { key: 'listings', label: 'Listings', icon: ClipboardList },
  { key: 'earn-apps', label: 'Earn Apps', icon: Coins },
  { key: 'reviews', label: 'Reviews', icon: MessageSquare },
];

const mobileNavItems: { key: TabKey; label: string; icon: any }[] = [
  { key: 'students', label: 'Students', icon: GraduationCap },
  { key: 'admins', label: 'Admins', icon: BookOpen },
  { key: 'listings', label: 'Listings', icon: ClipboardList },
  { key: 'more', label: 'More', icon: MoreHorizontal },
];

const MasterAdmin = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<TabKey>('students');
  const [moreOpen, setMoreOpen] = useState(false);
  const isMobile = useIsMobile();

  if (!user || user.email !== MASTER_EMAIL) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="max-w-sm w-full">
          <CardContent className="p-8 text-center">
            <Shield className="w-12 h-12 text-destructive mx-auto mb-4" />
            <h2 className="text-lg font-bold text-foreground mb-2">Access Denied</h2>
            <p className="text-sm text-muted-foreground mb-4">This page is restricted to the master admin.</p>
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
      case 'students': return <StudentsList search={search} />;
      case 'admins': return <AdminsList search={search} />;
      case 'listings': return <ListingsList search={search} />;
      case 'earn-apps': return <EarnAppsList search={search} />;
      case 'reviews': return <ReviewsList search={search} />;
      default: return <StudentsList search={search} />;
    }
  };

  // Desktop layout with sidebar
  if (!isMobile) {
    return (
      <div className="min-h-screen flex bg-background">
        {/* Sidebar */}
        <div className="w-64 border-r border-border bg-card flex flex-col shrink-0">
          <div className="p-4 border-b border-border">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
                <Shield className="w-5 h-5 text-primary-foreground" />
              </div>
              <div>
                <p className="text-sm font-bold text-foreground">Master Admin</p>
                <p className="text-[10px] text-muted-foreground">{MASTER_EMAIL}</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 p-3 space-y-1">
            {sidebarItems.map(item => (
              <button key={item.key} onClick={() => setActiveTab(item.key)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === item.key ? 'bg-accent/10 text-accent' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}>
                <item.icon className="w-4 h-4" />
                {item.label}
              </button>
            ))}
          </nav>

          <div className="p-3 border-t border-border">
            <Button variant="ghost" className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/5" onClick={signOut}>
              <LogOut className="w-4 h-4 mr-2" /> Sign Out
            </Button>
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center border-b border-border px-6 bg-card gap-4">
            <h1 className="text-lg font-semibold text-foreground capitalize">{activeTab.replace('-', ' ')}</h1>
            <div className="flex-1" />
            <div className="relative w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9" />
            </div>
          </header>

          <main className="flex-1 overflow-auto p-6">
            <StatsCards />
            <div className="mt-6">{renderContent()}</div>
          </main>
        </div>
      </div>
    );
  }

  // Mobile layout
  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-lg border-b border-border px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Shield className="w-4 h-4 text-primary-foreground" />
          </div>
          <div className="flex-1">
            <h1 className="text-base font-bold text-foreground">Master Admin</h1>
            <p className="text-[10px] text-muted-foreground">{MASTER_EMAIL}</p>
          </div>
          <Button variant="destructive" size="sm" className="gap-1.5 text-xs" onClick={signOut}>
            <LogOut className="w-3.5 h-3.5" /> Logout
          </Button>
        </div>
      </div>

      <div className="px-4 mt-4 pb-4">
        <StatsCards />
        <div className="relative my-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        {renderContent()}
      </div>

      {/* Mobile Bottom Nav */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-card border-t border-border safe-area-bottom">
        <div className="flex items-center justify-around h-16">
          {mobileNavItems.map(item => (
            <button key={item.key} onClick={() => handleTabChange(item.key)}
              className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-lg transition-colors ${
                (item.key === 'more' ? moreOpen : activeTab === item.key) ? 'text-accent' : 'text-muted-foreground'
              }`}>
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* More menu dialog */}
      <Dialog open={moreOpen} onOpenChange={setMoreOpen}>
        <DialogContent className="max-w-xs">
          <DialogHeader><DialogTitle>More Options</DialogTitle></DialogHeader>
          <div className="space-y-2 mt-2">
            {[
              { key: 'earn-apps' as TabKey, label: 'Earn Apps', icon: Coins },
              { key: 'reviews' as TabKey, label: 'Reviews', icon: MessageSquare },
            ].map(item => (
              <button key={item.key} onClick={() => { setActiveTab(item.key); setMoreOpen(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-muted/50 hover:bg-muted text-sm font-medium text-foreground">
                <item.icon className="w-5 h-5 text-muted-foreground" />
                {item.label}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

/* ── Stats Cards ── */
const StatsCards = () => {
  const { data } = useQuery({
    queryKey: ['master-stats'],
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
    { label: 'Libraries', value: data?.libraries ?? '—', icon: BookOpen, color: 'text-green-500' },
    { label: 'Listings', value: data?.listings ?? '—', icon: ClipboardList, color: 'text-orange-500' },
    { label: 'Apps', value: data?.apps ?? '—', icon: Coins, color: 'text-yellow-500' },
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
const StudentsList = ({ search }: { search: string }) => {
  const queryClient = useQueryClient();

  const { data: students = [], isLoading } = useQuery({
    queryKey: ['master-students'],
    queryFn: async () => {
      const { data: roles } = await supabase.from('user_roles').select('user_id').eq('role', 'student');
      if (!roles?.length) return [];
      const ids = roles.map(r => r.user_id);
      const { data: profiles } = await supabase.from('profiles').select('*').in('user_id', ids);
      return profiles || [];
    },
  });

  const blockMutation = useMutation({
    mutationFn: async ({ userId, block }: { userId: string; block: boolean }) => {
      const { error } = await supabase.from('profiles').update({ is_blocked: block } as any).eq('user_id', userId);
      if (error) throw error;
    },
    onSuccess: (_, { block }) => {
      toast.success(block ? 'Student blocked' : 'Student unblocked');
      queryClient.invalidateQueries({ queryKey: ['master-students'] });
    },
    onError: () => toast.error('Failed to update'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (userId: string) => {
      await supabase.from('user_roles').delete().eq('user_id', userId);
      await supabase.from('profiles').delete().eq('user_id', userId);
    },
    onSuccess: () => {
      toast.success('User deleted');
      queryClient.invalidateQueries({ queryKey: ['master-students'] });
      queryClient.invalidateQueries({ queryKey: ['master-stats'] });
    },
    onError: () => toast.error('Failed to delete'),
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
                <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                  {s.avatar_url ? <img src={s.avatar_url} className="w-10 h-10 rounded-full object-cover" alt="" /> : <GraduationCap className="w-5 h-5 text-accent" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-foreground truncate">{s.display_name || 'Unnamed'}</p>
                    {isBlocked && <Badge variant="destructive" className="text-[9px] px-1.5 py-0">Blocked</Badge>}
                  </div>
                  <p className="text-[10px] text-muted-foreground">{s.city || '—'} • {s.college_name || '—'}</p>
                  <p className="text-[10px] text-muted-foreground">{s.course || '—'} • {s.class_name || '—'}</p>
                  {s.referral_code && <p className="text-[10px] text-primary mt-0.5">Referral: {s.referral_code} ({s.referral_count || 0} refs)</p>}
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <Button variant={isBlocked ? 'outline' : 'destructive'} size="sm" className="text-xs h-7"
                    onClick={() => blockMutation.mutate({ userId: s.user_id, block: !isBlocked })} disabled={blockMutation.isPending}>
                    {isBlocked ? <><CheckCircle className="w-3 h-3 mr-1" /> Unblock</> : <><Ban className="w-3 h-3 mr-1" /> Block</>}
                  </Button>
                  <Button variant="ghost" size="sm" className="text-xs h-7 text-destructive hover:text-destructive"
                    onClick={() => { if (confirm('Delete this user permanently?')) deleteMutation.mutate(s.user_id); }}>
                    <Trash2 className="w-3 h-3 mr-1" /> Delete
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
      {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No students found</p>}
    </div>
  );
};

/* ── Admins List with Verified Toggle + Filters ── */
const AdminsList = ({ search }: { search: string }) => {
  const queryClient = useQueryClient();
  const [cityFilter, setCityFilter] = useState('');
  const [pinFilter, setPinFilter] = useState('');

  const { data: admins = [], isLoading } = useQuery({
    queryKey: ['master-admins'],
    queryFn: async () => {
      const { data: roles } = await supabase.from('user_roles').select('user_id').eq('role', 'admin');
      if (!roles?.length) return [];
      const ids = roles.map(r => r.user_id);
      const [profilesRes, librariesRes] = await Promise.all([
        supabase.from('profiles').select('*').in('user_id', ids),
        supabase.from('libraries').select('id, admin_id, name, business_type, is_verified, address').in('admin_id', ids),
      ]);
      return (profilesRes.data || []).map(p => ({
        ...p,
        libraries: (librariesRes.data || []).filter(l => l.admin_id === p.user_id),
      }));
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
      {filtered.map(a => (
        <Card key={a.id}>
          <CardContent className="p-3">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                {a.avatar_url ? <img src={a.avatar_url} className="w-10 h-10 rounded-full object-cover" alt="" /> : <BookOpen className="w-5 h-5 text-primary" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{a.display_name || 'Unnamed Admin'}</p>
                <p className="text-[10px] text-muted-foreground">{a.city || '—'} {a.pin_code ? `• ${a.pin_code}` : ''}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Badge variant="outline" className="text-[10px]">{a.libraries.length} lib{a.libraries.length !== 1 ? 's' : ''}</Badge>
                <Button variant="ghost" size="icon" className="h-7 w-7" title="Send help email"
                  onClick={() => window.open(`mailto:?subject=Help from Navadhyay Admin&body=Dear ${a.display_name || 'Admin'},`, '_blank')}>
                  <MessageSquare className="w-3.5 h-3.5 text-muted-foreground" />
                </Button>
              </div>
            </div>
            {/* Libraries with verified toggle */}
            {a.libraries.length > 0 && (
              <div className="ml-12 space-y-1.5">
                {a.libraries.map((lib: any) => (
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
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ))}
      {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No admins found</p>}
    </div>
  );
};

/* ── Listings Management with Filters ── */
const ListingsList = ({ search }: { search: string }) => {
  const queryClient = useQueryClient();
  const [selectedListing, setSelectedListing] = useState<any>(null);
  const [cityFilter, setCityFilter] = useState('');
  const [areaFilter, setAreaFilter] = useState('');
  const [pinFilter, setPinFilter] = useState('');

  const { data: listings = [], isLoading } = useQuery({
    queryKey: ['master-listings'],
    queryFn: async () => {
      const { data } = await supabase.from('listings').select('*').order('created_at', { ascending: false });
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
      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <Input placeholder="City..." value={cityFilter} onChange={e => setCityFilter(e.target.value)} className="h-8 text-xs w-32" />
        <Input placeholder="Area..." value={areaFilter} onChange={e => setAreaFilter(e.target.value)} className="h-8 text-xs w-32" />
        <Input placeholder="Pin code..." value={pinFilter} onChange={e => setPinFilter(e.target.value)} className="h-8 text-xs w-28" maxLength={6} />
        {(cityFilter || areaFilter || pinFilter) && <Button variant="ghost" size="sm" className="text-xs h-8" onClick={() => { setCityFilter(''); setAreaFilter(''); setPinFilter(''); }}>Clear</Button>}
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
    </div>
  );
};

/* ── Earn Apps List with inline CRUD ── */
const EarnAppsList = ({ search }: { search: string }) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<any>(null);
  const [form, setForm] = useState({ name: '', description: '', logo_url: '', play_store_link: '', category: 'browser', meta_info: '' });

  const { data: apps = [], isLoading } = useQuery({
    queryKey: ['master-earn-apps'],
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
                  {app.is_active ? <Badge className="text-[9px] bg-green-500/10 text-green-600 border-0">Live</Badge> : <Badge variant="destructive" className="text-[9px]">Hidden</Badge>}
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
};

/* ── Reviews List ── */
const ReviewsList = ({ search }: { search: string }) => {
  const queryClient = useQueryClient();
  const { data: reviews = [], isLoading } = useQuery({
    queryKey: ['master-reviews'],
    queryFn: async () => {
      const { data } = await supabase.from('earn_app_reviews').select('*, earn_apps(name)').order('created_at', { ascending: false });
      return data || [];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('earn_app_reviews').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success('Review deleted'); queryClient.invalidateQueries({ queryKey: ['master-reviews'] }); },
  });

  const filtered = reviews.filter(r =>
    (r.review_text || '').toLowerCase().includes(search.toLowerCase()) ||
    ((r as any).earn_apps?.name || '').toLowerCase().includes(search.toLowerCase())
  );
  if (isLoading) return <SkeletonList />;

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">{filtered.length} reviews</p>
      {filtered.map(r => (
        <Card key={r.id}>
          <CardContent className="p-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-yellow-500/10 flex items-center justify-center shrink-0">
                <Star className="w-4 h-4 text-yellow-500" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-foreground">{(r as any).earn_apps?.name || 'Unknown App'}</p>
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: r.rating }).map((_, i) => <Star key={i} className="w-3 h-3 fill-yellow-500 text-yellow-500" />)}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{r.review_text || 'No text'}</p>
                <p className="text-[10px] text-muted-foreground mt-1">{r.created_at ? new Date(r.created_at).toLocaleDateString() : ''}</p>
              </div>
              <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive shrink-0"
                onClick={() => { if (confirm('Delete this review?')) deleteMutation.mutate(r.id); }}>
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
      {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No reviews found</p>}
    </div>
  );
};

/* ── Skeleton ── */
const SkeletonList = () => (
  <div className="space-y-3">
    {Array.from({ length: 3 }).map((_, i) => (
      <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />
    ))}
  </div>
);

export default MasterAdmin;
