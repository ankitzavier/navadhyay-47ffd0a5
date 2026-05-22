import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import AdminLayout from '@/components/AdminLayout';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';
import DashboardHeader from './_shared/DashboardHeader';
import StatCard from './_shared/StatCard';
import QuickActionTile from './_shared/QuickActionTile';
import PendingRequestsBanner from './_shared/PendingRequestsBanner';
import {
  VecBed, VecKey, VecRupee, VecUsers,
  VecPlus, VecHouse, VecChart, VecBell, VecCalendar,
} from '@/components/vectors';

const PGDashboard = ({ library }: { library: any }) => {
  const queryClient = useQueryClient();
  const label = library?.business_type === 'hostel' ? 'Hostel' : 'PG';

  const { data: stats } = useQuery({
    queryKey: ['dashboard-stats-pg', library?.id],
    queryFn: async () => {
      if (!library) return null;
      const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
      const [seatsRes, revenueRes, tenantsRes, pendingRes, membersHistory] = await Promise.all([
        supabase.from('seats').select('is_occupied').eq('library_id', library.id),
        supabase.from('billing_records').select('amount').eq('library_id', library.id).eq('status', 'paid').gte('created_at', monthStart.toISOString()),
        supabase.from('members').select('id', { count: 'exact' }).eq('library_id', library.id).eq('status', 'active'),
        supabase.from('student_memberships').select('id', { count: 'exact' }).eq('library_id', library.id).eq('status', 'pending'),
        supabase.from('members').select('created_at').eq('library_id', library.id),
      ]);
      const occupied = seatsRes.data?.filter((s) => s.is_occupied).length ?? 0;
      const totalBeds = seatsRes.data?.length ?? library?.total_seats ?? 0;
      const revenue = revenueRes.data?.reduce((sum, r) => sum + Number(r.amount), 0) ?? 0;

      const trend: { month: string; tenants: number }[] = [];
      const now = new Date();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const next = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
        const c = membersHistory.data?.filter((m) => new Date(m.created_at) < next).length ?? 0;
        trend.push({ month: d.toLocaleString('en', { month: 'short' }), tenants: c });
      }

      return {
        occupied, totalBeds, vacant: totalBeds - occupied, revenue,
        tenants: tenantsRes.count ?? 0, pendingRequests: pendingRes.count ?? 0, trend,
      };
    },
    enabled: !!library,
    refetchInterval: 30000,
  });

  useEffect(() => {
    if (!library) return;
    const ch = supabase.channel(`pg-dash-${library.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'seats', filter: `library_id=eq.${library.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['dashboard-stats-pg', library.id] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'members', filter: `library_id=eq.${library.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['dashboard-stats-pg', library.id] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'billing_records', filter: `library_id=eq.${library.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['dashboard-stats-pg', library.id] }))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [library, queryClient]);

  const occupancyPct = stats?.totalBeds ? Math.round((stats.occupied / stats.totalBeds) * 100) : 0;

  return (
    <AdminLayout title={library?.name || `${label} Dashboard`}>
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-6">
        <DashboardHeader title={library?.name || `${label} Dashboard`} subtitle={`Manage your ${label.toLowerCase()} — beds, tenants & rent`} />

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <StatCard vector={VecBed} value={`${stats?.occupied ?? 0} / ${stats?.totalBeds ?? 0}`} label="Beds Occupied" tint="text-accent bg-accent/10" />
              <StatCard vector={VecKey} value={stats?.vacant ?? 0} label="Vacant Beds" tint="text-green-500 bg-green-500/10" delay={0.05} />
              <StatCard vector={VecRupee} value={`₹${stats?.revenue ?? 0}`} label="This Month Rent" tint="text-orange-500 bg-orange-500/10" delay={0.1} />
              <StatCard vector={VecUsers} value={stats?.tenants ?? 0} label="Active Tenants" tint="text-blue-500 bg-blue-500/10" delay={0.15} />
            </div>

            <div>
              <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">Quick Actions</h2>
              <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
                <QuickActionTile vector={VecPlus} label="Add Tenant" to="/members?action=add" tint="text-accent" />
                <QuickActionTile vector={VecHouse} label="Bed Map" to="/seats" tint="text-blue-500" />
                <QuickActionTile vector={VecRupee} label="Rent / Billing" to="/billing" tint="text-orange-500" />
                <QuickActionTile vector={VecCalendar} label="Attendance" to="/attendance-history" tint="text-green-500" />
                <QuickActionTile vector={VecChart} label="Analytics" to="/analytics" tint="text-purple-500" />
                <QuickActionTile vector={VecBell} label={`Requests${stats?.pendingRequests ? ` (${stats.pendingRequests})` : ''}`} to="/membership-requests" tint="text-orange-500" />
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4 md:p-5">
                <div className="flex items-baseline justify-between mb-4">
                  <h3 className="text-sm font-semibold text-foreground">Tenant Growth (6 months)</h3>
                  <span className="text-xs text-muted-foreground">{occupancyPct}%</span>
                </div>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats?.trend ?? []}>
                      <defs>
                        <linearGradient id="pgGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--accent))" stopOpacity={0.5} />
                          <stop offset="95%" stopColor="hsl(var(--accent))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                      <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                      <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', background: 'hsl(var(--background))' }} />
                      <Area type="monotone" dataKey="tenants" stroke="hsl(var(--accent))" fill="url(#pgGrad)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <PendingRequestsBanner count={stats?.pendingRequests ?? 0} label="Pending Tenant Request" />
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default PGDashboard;
