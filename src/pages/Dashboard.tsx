import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import BottomNav from '@/components/BottomNav';
import { Users, Armchair, IndianRupee, TrendingUp, UserPlus, ScanLine, LogOut, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';

const Dashboard = () => {
  const { data: library, isLoading: libLoading } = useLibrary();
  const navigate = useNavigate();

  const { data: stats } = useQuery({
    queryKey: ['dashboard-stats', library?.id],
    queryFn: async () => {
      if (!library) return null;
      const today = new Date().toISOString().split('T')[0];

      const [activeRes, seatsRes, revenueRes, hourlyRes] = await Promise.all([
        supabase
          .from('attendance_logs')
          .select('id', { count: 'exact' })
          .eq('library_id', library.id)
          .is('exit_time', null),
        supabase
          .from('seats')
          .select('is_occupied')
          .eq('library_id', library.id),
        supabase
          .from('billing_records')
          .select('amount')
          .eq('library_id', library.id)
          .eq('status', 'paid')
          .gte('created_at', `${today}T00:00:00`),
        supabase
          .from('attendance_logs')
          .select('entry_time')
          .eq('library_id', library.id)
          .gte('entry_time', `${today}T00:00:00`),
      ]);

      const occupied = seatsRes.data?.filter((s) => s.is_occupied).length ?? 0;
      const totalSeats = seatsRes.data?.length ?? 0;
      const revenue = revenueRes.data?.reduce((sum, r) => sum + Number(r.amount), 0) ?? 0;

      // Peak hours
      const hourCounts: Record<number, number> = {};
      hourlyRes.data?.forEach((log) => {
        const hour = new Date(log.entry_time).getHours();
        hourCounts[hour] = (hourCounts[hour] || 0) + 1;
      });
      const peakData = Array.from({ length: 16 }, (_, i) => ({
        hour: `${(i + 6).toString().padStart(2, '0')}:00`,
        count: hourCounts[i + 6] || 0,
      }));

      return {
        activeUsers: activeRes.count ?? 0,
        occupied,
        totalSeats,
        revenue,
        peakData,
      };
    },
    enabled: !!library,
    refetchInterval: 30000,
  });

  if (libLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="max-w-lg mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-foreground">{library?.name || 'Dashboard'}</h1>
            <p className="text-sm text-muted-foreground">Welcome back, Admin</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
            <span className="text-accent font-semibold text-sm">
              {library?.name?.charAt(0) || 'A'}
            </span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
                  <Users className="w-4 h-4 text-accent" />
                </div>
              </div>
              <p className="text-2xl font-bold text-foreground">{stats?.activeUsers ?? 0}</p>
              <p className="text-xs text-muted-foreground">Active Now</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-success/10 flex items-center justify-center">
                  <Armchair className="w-4 h-4 text-success" />
                </div>
              </div>
              <p className="text-2xl font-bold text-foreground">
                {(stats?.totalSeats ?? 0) - (stats?.occupied ?? 0)}
              </p>
              <p className="text-xs text-muted-foreground">
                Seats Free / {stats?.totalSeats ?? 0}
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-warning/10 flex items-center justify-center">
                  <IndianRupee className="w-4 h-4 text-warning" />
                </div>
              </div>
              <p className="text-2xl font-bold text-foreground">₹{stats?.revenue ?? 0}</p>
              <p className="text-xs text-muted-foreground">Today's Revenue</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-primary" />
                </div>
              </div>
              <p className="text-2xl font-bold text-foreground">{stats?.occupied ?? 0}</p>
              <p className="text-xs text-muted-foreground">Occupied Seats</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">Quick Actions</h2>
        <div className="grid grid-cols-3 gap-3 mb-6">
          <Button
            variant="outline"
            className="h-20 flex-col gap-2 border-0 shadow-sm bg-card"
            onClick={() => navigate('/members?action=add')}
          >
            <UserPlus className="w-5 h-5 text-accent" />
            <span className="text-xs">Add User</span>
          </Button>
          <Button
            variant="outline"
            className="h-20 flex-col gap-2 border-0 shadow-sm bg-card"
            onClick={() => navigate('/scanner?mode=entry')}
          >
            <ScanLine className="w-5 h-5 text-success" />
            <span className="text-xs">Scan Entry</span>
          </Button>
          <Button
            variant="outline"
            className="h-20 flex-col gap-2 border-0 shadow-sm bg-card"
            onClick={() => navigate('/scanner?mode=exit')}
          >
            <LogOut className="w-5 h-5 text-destructive" />
            <span className="text-xs">Scan Exit</span>
          </Button>
        </div>

        {/* Peak Hours Chart */}
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3">Today's Peak Hours</h3>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats?.peakData ?? []}>
                  <XAxis
                    dataKey="hour"
                    tick={{ fontSize: 10 }}
                    interval={2}
                    className="text-muted-foreground"
                  />
                  <YAxis hide />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: 'none',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                    }}
                  />
                  <Bar dataKey="count" fill="hsl(217, 91%, 60%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
      <BottomNav />
    </div>
  );
};

export default Dashboard;
