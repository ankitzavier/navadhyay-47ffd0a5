import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ArrowLeft, Users, GraduationCap, Shield, Search, BookOpen, Coins } from 'lucide-react';

const MASTER_EMAIL = 'ankitzavier@gmail.com';

const MasterAdmin = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('students');

  // Guard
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
        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search by name or email..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="w-full grid grid-cols-3">
            <TabsTrigger value="students" className="gap-1.5">
              <GraduationCap className="w-3.5 h-3.5" /> Students
            </TabsTrigger>
            <TabsTrigger value="admins" className="gap-1.5">
              <BookOpen className="w-3.5 h-3.5" /> Admins
            </TabsTrigger>
            <TabsTrigger value="earn-apps" className="gap-1.5">
              <Coins className="w-3.5 h-3.5" /> Earn Apps
            </TabsTrigger>
          </TabsList>

          <TabsContent value="students"><StudentsList search={search} /></TabsContent>
          <TabsContent value="admins"><AdminsList search={search} /></TabsContent>
          <TabsContent value="earn-apps">
            <div className="mt-4">
              <Button onClick={() => navigate('/admin/earn-apps')} className="w-full gap-2">
                <Coins className="w-4 h-4" /> Open Earn Apps Manager
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

const StudentsList = ({ search }: { search: string }) => {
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

  const filtered = students.filter(s =>
    (s.display_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (s.city || '').toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) return <div className="space-y-3 mt-4">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />)}</div>;

  return (
    <div className="mt-4 space-y-2">
      <p className="text-xs text-muted-foreground">{filtered.length} students found</p>
      {filtered.map(s => (
        <Card key={s.id}>
          <CardContent className="p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-accent" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{s.display_name || 'Unnamed'}</p>
              <p className="text-[10px] text-muted-foreground">{s.city || 'No city'} • {s.college_name || 'No college'}</p>
            </div>
            <Badge variant="secondary" className="text-[10px]">Student</Badge>
          </CardContent>
        </Card>
      ))}
      {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No students found</p>}
    </div>
  );
};

const AdminsList = ({ search }: { search: string }) => {
  const { data: admins = [], isLoading } = useQuery({
    queryKey: ['master-admins'],
    queryFn: async () => {
      const { data: roles } = await supabase.from('user_roles').select('user_id').eq('role', 'admin');
      if (!roles?.length) return [];
      const ids = roles.map(r => r.user_id);
      const { data: profiles } = await supabase.from('profiles').select('*').in('user_id', ids);
      // Also fetch libraries
      const { data: libraries } = await supabase.from('libraries').select('admin_id, name').in('admin_id', ids);
      return (profiles || []).map(p => ({
        ...p,
        libraries: (libraries || []).filter(l => l.admin_id === p.user_id),
      }));
    },
  });

  const filtered = admins.filter(a =>
    (a.display_name || '').toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) return <div className="space-y-3 mt-4">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />)}</div>;

  return (
    <div className="mt-4 space-y-2">
      <p className="text-xs text-muted-foreground">{filtered.length} admins found</p>
      {filtered.map(a => (
        <Card key={a.id}>
          <CardContent className="p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{a.display_name || 'Unnamed Admin'}</p>
              <p className="text-[10px] text-muted-foreground">
                {(a as any).libraries?.length > 0
                  ? (a as any).libraries.map((l: any) => l.name).join(', ')
                  : 'No libraries yet'}
              </p>
            </div>
            <Badge variant="outline" className="text-[10px]">Admin</Badge>
          </CardContent>
        </Card>
      ))}
      {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No admins found</p>}
    </div>
  );
};

export default MasterAdmin;
