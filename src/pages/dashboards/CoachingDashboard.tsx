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
  VecCap, VecBatch, VecRupee, VecBook,
  VecPlus, VecScan, VecChalkboard, VecChart, VecBell, VecCalendar,
} from '@/components/vectors';

const CoachingDashboard = ({ library }: { library: any }) => {
  const queryClient = useQueryClient();
  const batches = Array.isArray(library?.batches) ? library.batches : [];

  const { data: stats } = useQuery({
    queryKey: ['dashboard-stats-coaching', library?.id],
    queryFn: async () => {
      if (!library) return null;
      const today = new Date().toISOString().split('T')[0];
      const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
      const [studentsRes, feeRes, pendingFeeRes, pendingReqRes, attendanceTodayRes, membersRes] = await Promise.all([
        supabase.from('members').select('id', { count: 'exact' }).eq('library_id', library.id).eq('status', 'active'),
        supabase.from('billing_records').select('amount').eq('library_id', library.id).eq('status', 'paid').gte('created_at', monthStart.toISOString()),
        supabase.from('billing_records').select('id', { count: 'exact' }).eq('library_id', library.id).in('status', ['pending', 'overdue']),
        supabase.from('student_memberships').select('id', { count: 'exact' }).eq('library_id', library.id).eq('status', 'pending'),
        supabase.from('attendance_logs').select('member_id').eq('library_id', library.id).gte('entry_time', `${today}T00:00:00`),
        supabase.from('members').select('id, shift_name').eq('library_id', library.id).eq('status', 'active'),
      ]);

      const feesCollected = feeRes.data?.reduce((sum, r) => sum + Number(r.amount), 0) ?? 0;

      // Attendance per batch (shift_name acts as batch)
      const presentIds = new Set((attendanceTodayRes.data ?? []).map((r) => r.member_id));
      const perBatch: Record<string, { total: number; present: number }> = {};
      (membersRes.data ?? []).forEach((m) => {
        const b = m.shift_name || 'Unassigned';
        perBatch[b] = perBatch[b] || { total: 0, present: 0 };
        perBatch[b].total += 1;
        if (presentIds.has(m.id)) perBatch[b].present += 1;
      });
      const batchData = Object.entries(perBatch).map(([batch, v]) => ({ batch, present: v.present, total: v.total }));

      return {
        students: studentsRes.count ?? 0,
        activeBatches: batches.length,
        feesCollected,
        pendingFees: pendingFeeRes.count ?? 0,
        pendingRequests: pendingReqRes.count ?? 0,
        batchData,
      };
    },
    enabled: !!library,
    refetchInterval: 30000,
  });

  useEffect(() => {
    if (!library) return;
    const ch = supabase.channel(`coaching-dash-${library.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'members', filter: `library_id=eq.${library.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['dashboard-stats-coaching', library.id] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'billing_records', filter: `library_id=eq.${library.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['dashboard-stats-coaching', library.id] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_logs', filter: `library_id=eq.${library.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['dashboard-stats-coaching', library.id] }))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [library, queryClient]);

  return (
    <AdminLayout title={library?.name || 'Coaching Center'}>
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-6">
        <DashboardHeader title={library?.name || 'Coaching Center'} subtitle="Students, batches & fees in one view" />

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <StatCard vector={VecCap} value={stats?.students ?? 0} label="Total Students" tint="text-accent bg-accent/10" />
              <StatCard vector={VecBatch} value={stats?.activeBatches ?? 0} label="Active Batches" tint="text-blue-500 bg-blue-500/10" delay={0.05} />
              <StatCard vector={VecRupee} value={`₹${stats?.feesCollected ?? 0}`} label="Fees This Month" tint="text-green-500 bg-green-500/10" delay={0.1} />
              <StatCard vector={VecBook} value={stats?.pendingFees ?? 0} label="Pending Fees" tint="text-orange-500 bg-orange-500/10" delay={0.15} />
            </div>

            <div>
              <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">Quick Actions</h2>
              <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
                <QuickActionTile vector={VecPlus} label="Add Student" to="/members?action=add" tint="text-accent" />
                <QuickActionTile vector={VecScan} label="Take Attendance" to="/scanner?mode=entry" tint="text-green-500" />
                <QuickActionTile vector={VecChalkboard} label="Batches" to="/settings" tint="text-blue-500" />
                <QuickActionTile vector={VecRupee} label="Fees" to="/billing" tint="text-orange-500" />
                <QuickActionTile vector={VecChart} label="Analytics" to="/analytics" tint="text-purple-500" />
                <QuickActionTile vector={VecCalendar} label="Attendance Log" to="/attendance-history" tint="text-pink-500" />
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4 md:p-5">
                <h3 className="text-sm font-semibold text-foreground mb-4">Today's Attendance by Batch</h3>
                <div className="h-48">
                  {(stats?.batchData ?? []).length === 0 ? (
                    <div className="h-full flex items-center justify-center text-xs text-muted-foreground">No batch attendance yet today</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats?.batchData ?? []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="batch" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                        <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                        <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', background: 'hsl(var(--background))' }} />
                        <Bar dataKey="total" fill="hsl(var(--muted))" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="present" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </CardContent>
            </Card>

            <PendingRequestsBanner count={stats?.pendingRequests ?? 0} label="Pending Admission Request" />
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default CoachingDashboard;
