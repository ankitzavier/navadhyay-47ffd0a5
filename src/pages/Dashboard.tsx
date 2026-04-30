import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import AdminLayout from '@/components/AdminLayout';
import { StatsSkeleton } from '@/components/ListSkeleton';
import { Users, Armchair, IndianRupee, TrendingUp, UserPlus, ScanLine, LogOut, MessageCircle, Bell, CalendarCheck, BarChart3, Settings, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';
import { motion } from 'framer-motion';
import NotificationBell from '@/components/NotificationBell';

const Dashboard = () => {
  const { data: library, isLoading: libLoading } = useLibrary();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: stats } = useQuery({
    queryKey: ['dashboard-stats', library?.id],
    queryFn: async () => {
      if (!library) return null;
      const today = new Date().toISOString().split('T')[0];
      const [activeRes, seatsRes, revenueRes, hourlyRes, membersRes, pendingRes] = await Promise.all([
        supabase.from('attendance_logs').select('id', { count: 'exact' }).eq('library_id', library.id).is('exit_time', null),
        supabase.from('seats').select('is_occupied').eq('library_id', library.id),
        supabase.from('billing_records').select('amount').eq('library_id', library.id).eq('status', 'paid').gte('created_at', `${today}T00:00:00`),
        supabase.from('attendance_logs').select('entry_time').eq('library_id', library.id).gte('entry_time', `${today}T00:00:00`),
        supabase.from('members').select('id', { count: 'exact' }).eq('library_id', library.id).eq('status', 'active'),
        supabase.from('student_memberships').select('id', { count: 'exact' }).eq('library_id', library.id).eq('status', 'pending'),
      ]);
      const occupied = seatsRes.data?.filter((s) => s.is_occupied).length ?? 0;
      const totalSeats = seatsRes.data?.length ?? 0;
      const revenue = revenueRes.data?.reduce((sum, r) => sum + Number(r.amount), 0) ?? 0;
      const hourCounts: Record<number, number> = {};
      hourlyRes.data?.forEach((log) => { const hour = new Date(log.entry_time).getHours(); hourCounts[hour] = (hourCounts[hour] || 0) + 1; });
      const peakData = Array.from({ length: 16 }, (_, i) => ({ hour: `${(i + 6).toString().padStart(2, '0')}:00`, count: hourCounts[i + 6] || 0 }));
      return {
        activeUsers: activeRes.count ?? 0, occupied, totalSeats, revenue, peakData,
        totalMembers: membersRes.count ?? 0, pendingRequests: pendingRes.count ?? 0,
      };
    },
    enabled: !!library,
    refetchInterval: 30000,
  });

  // Realtime: dashboard auto-updates when attendance/members/billing/memberships change
  useEffect(() => {
    if (!library) return;
    const ch = supabase.channel(`dashboard-realtime-${library.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_logs', filter: `library_id=eq.${library.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['dashboard-stats', library.id] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'members', filter: `library_id=eq.${library.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['dashboard-stats', library.id] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'billing_records', filter: `library_id=eq.${library.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['dashboard-stats', library.id] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'student_memberships', filter: `library_id=eq.${library.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['dashboard-stats', library.id] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'seats', filter: `library_id=eq.${library.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['dashboard-stats', library.id] }))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [library, queryClient]);

  if (libLoading) {
    return <AdminLayout title="Dashboard"><div className="max-w-6xl mx-auto px-4 py-6"><StatsSkeleton /></div></AdminLayout>;
  }

  return (
    <AdminLayout title={library?.name || 'Dashboard'}>
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-6">
        {/* Top Header with actions - mobile */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-4 md:hidden">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-foreground">{library?.name || 'Dashboard'}</h1>
              <p className="text-sm text-muted-foreground">Welcome back, Admin</p>
            </div>
            <div className="flex items-center gap-1">
              <NotificationBell />
              <Button variant="ghost" size="icon" onClick={() => navigate('/admin/chat')}>
                <MessageCircle className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </motion.div>

        {/* Desktop Header */}
        <div className="hidden md:flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground">{library?.name || 'Dashboard'}</h1>
            <p className="text-sm text-muted-foreground">Real-time overview of your library</p>
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell />
            <Button variant="outline" size="sm" className="gap-2" onClick={() => navigate('/admin/chat')}>
              <MessageCircle className="w-4 h-4" /> Messages
            </Button>
            <Button variant="outline" size="sm" className="gap-2" onClick={() => navigate('/settings')}>
              <Settings className="w-4 h-4" /> Settings
            </Button>
          </div>
        </div>

        {/* Stats Grid — 4 col on desktop, 2 on mobile */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { icon: Users, value: stats?.activeUsers ?? 0, label: 'Active Now', color: 'text-accent bg-accent/10' },
            { icon: Armchair, value: `${(stats?.totalSeats ?? 0) - (stats?.occupied ?? 0)} / ${stats?.totalSeats ?? 0}`, label: 'Seats Free', color: 'text-green-500 bg-green-500/10' },
            { icon: IndianRupee, value: `₹${stats?.revenue ?? 0}`, label: "Today's Revenue", color: 'text-orange-500 bg-orange-500/10' },
            { icon: TrendingUp, value: stats?.totalMembers ?? 0, label: 'Total Members', color: 'text-blue-500 bg-blue-500/10' },
          ].map(({ icon: Icon, value, label, color }, i) => (
            <motion.div key={label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-4 md:p-5">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <p className="text-2xl md:text-3xl font-bold text-foreground">{value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{label}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Two-column layout on desktop */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Quick Actions */}
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">Quick Actions</h2>
            <div className="grid grid-cols-3 gap-3">
              {[
                { icon: UserPlus, label: 'Add Member', color: 'text-accent', path: '/members?action=add' },
                { icon: ScanLine, label: 'Scan Entry', color: 'text-green-500', path: '/scanner?mode=entry' },
                { icon: LogOut, label: 'Scan Exit', color: 'text-destructive', path: '/scanner?mode=exit' },
                { icon: CalendarCheck, label: 'Attendance', color: 'text-blue-500', path: '/attendance-history' },
                { icon: BarChart3, label: 'Analytics', color: 'text-purple-500', path: '/analytics' },
                { icon: Bell, label: `Requests ${stats?.pendingRequests ? `(${stats.pendingRequests})` : ''}`, color: 'text-orange-500', path: '/membership-requests' },
                { icon: Plus, label: 'Add Listing', color: 'text-emerald-500', path: '/admin/listings' },
              ].map(({ icon: Icon, label, color, path }) => (
                <Button key={label} variant="outline" className="h-20 md:h-24 flex-col gap-2 border-0 shadow-sm bg-card hover:shadow-md transition-shadow" onClick={() => navigate(path)}>
                  <Icon className={`w-5 h-5 ${color}`} />
                  <span className="text-xs text-center leading-tight">{label}</span>
                </Button>
              ))}
            </div>
          </div>

          {/* Peak Hours Chart */}
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 md:p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4">Today's Peak Hours</h3>
              <div className="h-48 md:h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats?.peakData ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="hour" tick={{ fontSize: 10 }} interval={2} stroke="hsl(var(--muted-foreground))" />
                    <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', background: 'hsl(var(--background))', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                    <Bar dataKey="count" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Pending Requests Banner */}
        {(stats?.pendingRequests ?? 0) > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-6">
            <Card className="border-accent/30 bg-accent/5 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/membership-requests')}>
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                    <Bell className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{stats?.pendingRequests} Pending Membership Request{(stats?.pendingRequests ?? 0) > 1 ? 's' : ''}</p>
                    <p className="text-xs text-muted-foreground">Tap to review and approve</p>
                  </div>
                </div>
                <span className="text-xs text-accent font-medium">View →</span>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </AdminLayout>
  );
};

export default Dashboard;
