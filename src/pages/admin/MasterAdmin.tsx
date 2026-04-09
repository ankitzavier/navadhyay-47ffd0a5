import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ArrowLeft, Users, GraduationCap, Shield, Search, BookOpen, Coins, Ban, CheckCircle, Star, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

const MASTER_EMAIL = 'ankitzavier@gmail.com';

const MasterAdmin = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('students');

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

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-lg border-b border-border px-4 py-3">
        <div className="flex items-center gap-3 max-w-4xl mx-auto">
          <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-base font-bold text-foreground flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" /> Master Admin Panel
            </h1>
            <p className="text-[10px] text-muted-foreground">{MASTER_EMAIL}</p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 mt-4 pb-10">
        {/* Stats */}
        <StatsCards />

        {/* Search */}
        <div className="relative my-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search by name, city, college..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="w-full grid grid-cols-3">
            <TabsTrigger value="students" className="gap-1.5 text-xs">
              <GraduationCap className="w-3.5 h-3.5" /> Students
            </TabsTrigger>
            <TabsTrigger value="admins" className="gap-1.5 text-xs">
              <BookOpen className="w-3.5 h-3.5" /> Admins
            </TabsTrigger>
            <TabsTrigger value="earn-apps" className="gap-1.5 text-xs">
              <Coins className="w-3.5 h-3.5" /> Earn Apps
            </TabsTrigger>
          </TabsList>

          <TabsContent value="students"><StudentsList search={search} /></TabsContent>
          <TabsContent value="admins"><AdminsList search={search} /></TabsContent>
          <TabsContent value="earn-apps"><EarnAppsList search={search} /></TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

/* ── Stats Cards ── */
const StatsCards = () => {
  const { data } = useQuery({
    queryKey: ['master-stats'],
    queryFn: async () => {
      const [students, admins, apps] = await Promise.all([
        supabase.from('user_roles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
        supabase.from('user_roles').select('id', { count: 'exact', head: true }).eq('role', 'admin'),
        supabase.from('earn_apps').select('id', { count: 'exact', head: true }),
      ]);
      return { students: students.count || 0, admins: admins.count || 0, apps: apps.count || 0 };
    },
  });

  const stats = [
    { label: 'Students', value: data?.students ?? '—', icon: GraduationCap, color: 'text-accent' },
    { label: 'Admins', value: data?.admins ?? '—', icon: BookOpen, color: 'text-primary' },
    { label: 'Earn Apps', value: data?.apps ?? '—', icon: Coins, color: 'text-yellow-500' },
  ];

  return (
    <div className="grid grid-cols-3 gap-3">
      {stats.map(s => (
        <Card key={s.label}>
          <CardContent className="p-3 text-center">
            <s.icon className={`w-5 h-5 mx-auto mb-1 ${s.color}`} />
            <p className="text-xl font-bold text-foreground">{s.value}</p>
            <p className="text-[10px] text-muted-foreground">{s.label}</p>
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

  const filtered = students.filter(s =>
    (s.display_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (s.city || '').toLowerCase().includes(search.toLowerCase()) ||
    (s.college_name || '').toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) return <SkeletonList />;

  return (
    <div className="mt-4 space-y-2">
      <p className="text-xs text-muted-foreground">{filtered.length} students found</p>
      {filtered.map(s => {
        const isBlocked = (s as any).is_blocked;
        return (
          <Card key={s.id} className={isBlocked ? 'border-destructive/30 bg-destructive/5' : ''}>
            <CardContent className="p-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                  {s.avatar_url ? (
                    <img src={s.avatar_url} className="w-10 h-10 rounded-full object-cover" alt="" />
                  ) : (
                    <GraduationCap className="w-5 h-5 text-accent" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-foreground truncate">{s.display_name || 'Unnamed'}</p>
                    {isBlocked && <Badge variant="destructive" className="text-[9px] px-1.5 py-0">Blocked</Badge>}
                  </div>
                  <p className="text-[10px] text-muted-foreground">{s.city || '—'} • {s.college_name || '—'}</p>
                  <p className="text-[10px] text-muted-foreground">{s.course || '—'} • {s.class_name || '—'}</p>
                  {s.referral_code && (
                    <p className="text-[10px] text-primary mt-0.5">Referral: {s.referral_code} ({s.referral_count || 0} refs)</p>
                  )}
                </div>
                <Button
                  variant={isBlocked ? 'outline' : 'destructive'}
                  size="sm"
                  className="shrink-0 text-xs h-8"
                  onClick={() => blockMutation.mutate({ userId: s.user_id, block: !isBlocked })}
                  disabled={blockMutation.isPending}
                >
                  {isBlocked ? <><CheckCircle className="w-3 h-3 mr-1" /> Unblock</> : <><Ban className="w-3 h-3 mr-1" /> Block</>}
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
      {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No students found</p>}
    </div>
  );
};

/* ── Admins List ── */
const AdminsList = ({ search }: { search: string }) => {
  const { data: admins = [], isLoading } = useQuery({
    queryKey: ['master-admins'],
    queryFn: async () => {
      const { data: roles } = await supabase.from('user_roles').select('user_id').eq('role', 'admin');
      if (!roles?.length) return [];
      const ids = roles.map(r => r.user_id);
      const [profilesRes, librariesRes] = await Promise.all([
        supabase.from('profiles').select('*').in('user_id', ids),
        supabase.from('libraries').select('admin_id, name').in('admin_id', ids),
      ]);
      return (profilesRes.data || []).map(p => ({
        ...p,
        libraries: (librariesRes.data || []).filter(l => l.admin_id === p.user_id),
      }));
    },
  });

  const filtered = admins.filter(a =>
    (a.display_name || '').toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) return <SkeletonList />;

  return (
    <div className="mt-4 space-y-2">
      <p className="text-xs text-muted-foreground">{filtered.length} admins found</p>
      {filtered.map(a => (
        <Card key={a.id}>
          <CardContent className="p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              {a.avatar_url ? (
                <img src={a.avatar_url} className="w-10 h-10 rounded-full object-cover" alt="" />
              ) : (
                <BookOpen className="w-5 h-5 text-primary" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{a.display_name || 'Unnamed Admin'}</p>
              <p className="text-[10px] text-muted-foreground">
                {a.libraries.length > 0
                  ? a.libraries.map((l: any) => l.name).join(', ')
                  : 'No libraries yet'}
              </p>
              <p className="text-[10px] text-muted-foreground">{a.city || '—'}</p>
            </div>
            <Badge variant="outline" className="text-[10px]">{a.libraries.length} lib{a.libraries.length !== 1 ? 's' : ''}</Badge>
          </CardContent>
        </Card>
      ))}
      {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No admins found</p>}
    </div>
  );
};

/* ── Earn Apps List ── */
const EarnAppsList = ({ search }: { search: string }) => {
  const { data: apps = [], isLoading } = useQuery({
    queryKey: ['master-earn-apps'],
    queryFn: async () => {
      const { data } = await supabase.from('earn_apps').select('*').order('created_at', { ascending: false });
      return data || [];
    },
  });

  const filtered = apps.filter(a =>
    a.name.toLowerCase().includes(search.toLowerCase()) ||
    (a.description || '').toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) return <SkeletonList />;

  return (
    <div className="mt-4 space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">{filtered.length} apps</p>
        <Button size="sm" variant="outline" onClick={() => window.location.href = '/admin/earn-apps'} className="text-xs h-7">
          <Coins className="w-3 h-3 mr-1" /> Manage Apps
        </Button>
      </div>
      {filtered.map(app => (
        <Card key={app.id}>
          <CardContent className="p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center overflow-hidden">
              {app.logo_url ? (
                <img src={app.logo_url} className="w-10 h-10 object-cover rounded-lg" alt="" />
              ) : (
                <Coins className="w-5 h-5 text-accent" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{app.name}</p>
              <p className="text-[10px] text-muted-foreground truncate">{app.description || '—'}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <Badge variant="secondary" className="text-[9px]">{app.category}</Badge>
                {!app.is_active && <Badge variant="destructive" className="text-[9px]">Inactive</Badge>}
              </div>
            </div>
            {app.play_store_link && (
              <a href={app.play_store_link} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-4 h-4 text-muted-foreground" />
              </a>
            )}
          </CardContent>
        </Card>
      ))}
      {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No apps found</p>}
    </div>
  );
};

/* ── Skeleton ── */
const SkeletonList = () => (
  <div className="space-y-3 mt-4">
    {Array.from({ length: 3 }).map((_, i) => (
      <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />
    ))}
  </div>
);

export default MasterAdmin;
