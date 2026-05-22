import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import AdminLayout from '@/components/AdminLayout';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';
import DashboardHeader from './_shared/DashboardHeader';
import StatCard from './_shared/StatCard';
import QuickActionTile from './_shared/QuickActionTile';
import PendingRequestsBanner from './_shared/PendingRequestsBanner';
import {
  VecUsers, VecSeat, VecRupee, VecTrend,
  VecPlus, VecScan, VecLogOut, VecCalendar, VecChart, VecBell,
} from '@/components/vectors';

const LibraryDashboard = ({ library }: { library: any }) => {
  const queryClient = useQueryClient();

  const { data: stats } = useQuery({
    queryKey: ['dashboard-stats-library', library?.id],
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

  useEffect(() => {
    if (!library) return;
    const ch = supabase.channel(`dashboard-realtime-${library.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_logs', filter: `library_id=eq.${library.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['dashboard-stats-library', library.id] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'members', filter: `library_id=eq.${library.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['dashboard-stats-library', library.id] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'billing_records', filter: `library_id=eq.${library.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['dashboard-stats-library', library.id] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'seats', filter: `library_id=eq.${library.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['dashboard-stats-library', library.id] }))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [library, queryClient]);

  return (
    <AdminLayout title={library?.name || 'Dashboard'}>
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-6">
        <DashboardHeader title={library?.name || 'Library'} subtitle="Real-time overview of your library" />

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main column */}
          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <StatCard vector={VecUsers} value={stats?.activeUsers ?? 0} label="Active Now" tint="text-accent bg-accent/10" delay={0} />
              <StatCard vector={VecSeat} value={`${(stats?.totalSeats ?? 0) - (stats?.occupied ?? 0)} / ${stats?.totalSeats ?? 0}`} label="Seats Free" tint="text-green-500 bg-green-500/10" delay={0.05} />
              <StatCard vector={VecRupee} value={`₹${stats?.revenue ?? 0}`} label="Today's Revenue" tint="text-orange-500 bg-orange-500/10" delay={0.1} />
              <StatCard vector={VecTrend} value={stats?.totalMembers ?? 0} label="Total Members" tint="text-blue-500 bg-blue-500/10" delay={0.15} />
            </div>

            <div>
              <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">Quick Actions</h2>
              <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
                <QuickActionTile vector={VecPlus} label="Add Member" to="/members?action=add" tint="text-accent" />
                <QuickActionTile vector={VecScan} label="Scan Entry" to="/scanner?mode=entry" tint="text-green-500" />
                <QuickActionTile vector={VecLogOut} label="Scan Exit" to="/scanner?mode=exit" tint="text-destructive" />
                <QuickActionTile vector={VecCalendar} label="Attendance" to="/attendance-history" tint="text-blue-500" />
                <QuickActionTile vector={VecChart} label="Analytics" to="/analytics" tint="text-purple-500" />
                <QuickActionTile vector={VecBell} label={`Requests${stats?.pendingRequests ? ` (${stats.pendingRequests})` : ''}`} to="/membership-requests" tint="text-orange-500" />
              </div>
            </div>
          </div>

          {/* Side column */}
          <div className="space-y-6">
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4 md:p-5">
                <h3 className="text-sm font-semibold text-foreground mb-4">Today's Peak Hours</h3>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats?.peakData ?? []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="hour" tick={{ fontSize: 10 }} interval={2} stroke="hsl(var(--muted-foreground))" />
                      <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                      <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', background: 'hsl(var(--background))' }} />
                      <Bar dataKey="count" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <PendingRequestsBanner count={stats?.pendingRequests ?? 0} label="Pending Membership Request" />
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default LibraryDashboard;
