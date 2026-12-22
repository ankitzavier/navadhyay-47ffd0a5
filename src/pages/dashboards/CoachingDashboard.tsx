import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import AdminLayout from '@/components/AdminLayout';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';
import { motion } from 'framer-motion';
import { useNavigate } from '@/lib/router-compat';
import DashboardHeader from './_shared/DashboardHeader';
import PendingRequestsBanner from './_shared/PendingRequestsBanner';
import {
  VecCap, VecBatch, VecRupee, VecBook,
  VecPlus, VecScan, VecChalkboard, VecChart, VecCalendar,
} from '@/components/vectors';

const CoachingDashboard = ({ library }: { library: any }) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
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

      const presentIds = new Set((attendanceTodayRes.data ?? []).map((r) => r.member_id));
      const perBatch: Record<string, { total: number; present: number }> = {};
      (membersRes.data ?? []).forEach((m) => {
        const b = m.shift_name || 'Unassigned';
        perBatch[b] = perBatch[b] || { total: 0, present: 0 };
        perBatch[b].total += 1;
        if (presentIds.has(m.id)) perBatch[b].present += 1;
      });
      const batchData = Object.entries(perBatch).map(([batch, v]) => ({ batch, present: v.present, total: v.total }));
      const totalPresent = presentIds.size;
      const totalStudents = studentsRes.count ?? 0;
      const attendanceRate = totalStudents ? Math.round((totalPresent / totalStudents) * 100) : 0;

      return {
        students: totalStudents,
        activeBatches: batches.length,
        feesCollected,
        pendingFees: pendingFeeRes.count ?? 0,
        pendingRequests: pendingReqRes.count ?? 0,
        batchData,
        totalPresent,
        attendanceRate,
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

  const heroStats = [
    { vec: VecCap, label: 'Students', value: stats?.students ?? 0, tint: 'from-violet-500 to-fuchsia-500' },
    { vec: VecBatch, label: 'Batches', value: stats?.activeBatches ?? 0, tint: 'from-blue-500 to-cyan-500' },
    { vec: VecRupee, label: 'Fees (Month)', value: `₹${(stats?.feesCollected ?? 0).toLocaleString()}`, tint: 'from-emerald-500 to-green-500' },
    { vec: VecBook, label: 'Pending Fees', value: stats?.pendingFees ?? 0, tint: 'from-orange-500 to-rose-500' },
  ];

  const quickActions = [
    { vec: VecPlus, label: 'Add Student', to: '/members?action=add', accent: 'text-violet-600 bg-violet-500/10' },
    { vec: VecScan, label: 'Take Attendance', to: '/scanner?mode=entry', accent: 'text-emerald-600 bg-emerald-500/10' },
    { vec: VecChalkboard, label: 'Batches', to: '/settings', accent: 'text-blue-600 bg-blue-500/10' },
    { vec: VecRupee, label: 'Fees', to: '/billing', accent: 'text-orange-600 bg-orange-500/10' },
    { vec: VecChart, label: 'Analytics', to: '/analytics', accent: 'text-pink-600 bg-pink-500/10' },
    { vec: VecCalendar, label: 'Attendance Log', to: '/attendance-history', accent: 'text-cyan-600 bg-cyan-500/10' },
  ];

  return (
    <AdminLayout title={library?.name || 'Coaching Center'}>
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-6 space-y-6">
        <DashboardHeader title={library?.name || 'Coaching Center'} subtitle="Students, batches & fees in one view" />

        {/* Hero attendance card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary via-primary to-accent text-primary-foreground p-5 md:p-7"
        >
          <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -left-8 -bottom-8 w-40 h-40 rounded-full bg-white/5 blur-2xl" />
          <div className="relative flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider opacity-80">Today's Attendance</p>
              <div className="flex items-end gap-3 mt-2">
                <p className="text-4xl md:text-5xl font-bold leading-none">{stats?.totalPresent ?? 0}</p>
                <p className="text-sm opacity-80 mb-1">/ {stats?.students ?? 0} students</p>
              </div>
              <p className="text-xs opacity-80 mt-2">{stats?.attendanceRate ?? 0}% present so far</p>
            </div>
            <div className="flex gap-2">
              <Badge className="bg-white/15 text-primary-foreground border-0 hover:bg-white/20">{batches.length} Active Batches</Badge>
              {!!stats?.pendingFees && (
                <Badge className="bg-orange-500/90 text-white border-0">{stats.pendingFees} Pending Fees</Badge>
              )}
            </div>
          </div>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Stat tiles */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {heroStats.map((s, i) => (
                <motion.div key={s.label} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Card className="border-0 shadow-xs hover:shadow-md transition-all hover:-translate-y-0.5">
                    <CardContent className="p-4 md:p-5">
                      <div className={`w-11 h-11 rounded-xl mb-3 bg-gradient-to-br ${s.tint} text-white flex items-center justify-center shadow-xs`}>
                        <s.vec size={24} />
                      </div>
                      <p className="text-2xl md:text-[28px] font-bold text-foreground leading-tight">{s.value}</p>
                      <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* Quick actions */}
            <div>
              <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">Quick Actions</h2>
              <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
                {quickActions.map((a, i) => (
                  <motion.button
                    key={a.label}
                    onClick={() => navigate(a.to)}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.97 }}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 + i * 0.04 }}
                    className="rounded-2xl border border-border bg-card p-3 md:p-4 flex flex-col items-center gap-2 hover:shadow-md transition-shadow"
                  >
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${a.accent}`}>
                      <a.vec size={22} />
                    </div>
                    <span className="text-[11px] md:text-xs text-center leading-tight font-medium">{a.label}</span>
                  </motion.button>
                ))}
              </div>
            </div>
          </div>

          {/* Right column */}
          <div className="space-y-6">
            <Card className="border-0 shadow-xs">
              <CardContent className="p-4 md:p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-foreground">Today by Batch</h3>
                  <button onClick={() => navigate('/analytics')} className="text-xs text-accent hover:underline">View all</button>
                </div>
                <div className="h-56">
                  {(stats?.batchData ?? []).length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center gap-2 text-muted-foreground">
                      <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                        <VecChart size={20} />
                      </div>
                      <p className="text-xs">No attendance logged yet today</p>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats?.batchData ?? []} barGap={4}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                        <XAxis dataKey="batch" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                        <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
                        <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', background: 'hsl(var(--background))', fontSize: 12 }} />
                        <Bar dataKey="total" name="Enrolled" fill="hsl(var(--muted))" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="present" name="Present" fill="hsl(var(--accent))" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </CardContent>
            </Card>

            <PendingRequestsBanner count={stats?.pendingRequests ?? 0} label="Pending Admission Request" />

            {/* Tip */}
            <Card className="border-0 shadow-xs bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30">
              <CardContent className="p-4">
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1">💡 Tip</p>
                <p className="text-xs text-foreground/80 leading-relaxed">
                  Mark attendance daily with the scanner — students see live updates in their app and parents trust the data.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default CoachingDashboard;
