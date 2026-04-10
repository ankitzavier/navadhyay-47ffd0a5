import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import AdminLayout from '@/components/AdminLayout';
import { StatsSkeleton } from '@/components/ListSkeleton';
import { Users, Armchair, IndianRupee, TrendingUp, UserPlus, ScanLine, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { motion } from 'framer-motion';

const Dashboard = () => {
  const { data: library, isLoading: libLoading } = useLibrary();
  const navigate = useNavigate();

  const { data: stats } = useQuery({
    queryKey: ['dashboard-stats', library?.id],
    queryFn: async () => {
      if (!library) return null;
      const today = new Date().toISOString().split('T')[0];
      const [activeRes, seatsRes, revenueRes, hourlyRes] = await Promise.all([
        supabase.from('attendance_logs').select('id', { count: 'exact' }).eq('library_id', library.id).is('exit_time', null),
        supabase.from('seats').select('is_occupied').eq('library_id', library.id),
        supabase.from('billing_records').select('amount').eq('library_id', library.id).eq('status', 'paid').gte('created_at', `${today}T00:00:00`),
        supabase.from('attendance_logs').select('entry_time').eq('library_id', library.id).gte('entry_time', `${today}T00:00:00`),
      ]);
      const occupied = seatsRes.data?.filter((s) => s.is_occupied).length ?? 0;
      const totalSeats = seatsRes.data?.length ?? 0;
      const revenue = revenueRes.data?.reduce((sum, r) => sum + Number(r.amount), 0) ?? 0;
      const hourCounts: Record<number, number> = {};
      hourlyRes.data?.forEach((log) => { const hour = new Date(log.entry_time).getHours(); hourCounts[hour] = (hourCounts[hour] || 0) + 1; });
      const peakData = Array.from({ length: 16 }, (_, i) => ({ hour: `${(i + 6).toString().padStart(2, '0')}:00`, count: hourCounts[i + 6] || 0 }));
      return { activeUsers: activeRes.count ?? 0, occupied, totalSeats, revenue, peakData };
    },
    enabled: !!library,
    refetchInterval: 30000,
  });

  if (libLoading) {
    return (
      <AdminLayout title="Dashboard">
        <div className="max-w-5xl mx-auto px-4 py-6">
          <StatsSkeleton />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title={library?.name || 'Dashboard'}>
      <div className="max-w-5xl mx-auto px-4 py-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-2 md:hidden">
          <h1 className="text-xl font-bold text-foreground">{library?.name || 'Dashboard'}</h1>
          <p className="text-sm text-muted-foreground">Welcome back, Admin</p>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6 mt-4">
          {[
            { icon: Users, value: stats?.activeUsers ?? 0, label: 'Active Now', color: 'text-accent bg-accent/10' },
            { icon: Armchair, value: (stats?.totalSeats ?? 0) - (stats?.occupied ?? 0), label: `Seats Free / ${stats?.totalSeats ?? 0}`, color: 'text-success bg-success/10' },
            { icon: IndianRupee, value: `₹${stats?.revenue ?? 0}`, label: "Today's Revenue", color: 'text-warning bg-warning/10' },
            { icon: TrendingUp, value: stats?.occupied ?? 0, label: 'Occupied Seats', color: 'text-primary bg-primary/10' },
          ].map(({ icon: Icon, value, label, color }, i) => (
            <motion.div key={label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <p className="text-2xl font-bold text-foreground">{value}</p>
                  <p className="text-xs text-muted-foreground">{label}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {/* Quick Actions */}
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">Quick Actions</h2>
            <div className="grid grid-cols-3 gap-3 mb-6">
              <Button variant="outline" className="h-20 flex-col gap-2 border-0 shadow-sm bg-card" onClick={() => navigate('/members?action=add')}>
                <UserPlus className="w-5 h-5 text-accent" /><span className="text-xs">Add User</span>
              </Button>
              <Button variant="outline" className="h-20 flex-col gap-2 border-0 shadow-sm bg-card" onClick={() => navigate('/scanner?mode=entry')}>
                <ScanLine className="w-5 h-5 text-success" /><span className="text-xs">Scan Entry</span>
              </Button>
              <Button variant="outline" className="h-20 flex-col gap-2 border-0 shadow-sm bg-card" onClick={() => navigate('/scanner?mode=exit')}>
                <LogOut className="w-5 h-5 text-destructive" /><span className="text-xs">Scan Exit</span>
              </Button>
            </div>
          </div>

          {/* Peak Hours Chart */}
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <h3 className="text-sm font-semibold text-foreground mb-3">Today's Peak Hours</h3>
              <div className="h-40">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats?.peakData ?? []}>
                    <XAxis dataKey="hour" tick={{ fontSize: 10 }} interval={2} />
                    <YAxis hide />
                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                    <Bar dataKey="count" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
};

export default Dashboard;
