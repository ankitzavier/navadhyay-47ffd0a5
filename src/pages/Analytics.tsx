import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Card, CardContent } from '@/components/ui/card';
import BottomNav from '@/components/BottomNav';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, LineChart, Line } from 'recharts';
import { Loader2, Users, IndianRupee, Clock } from 'lucide-react';

const Analytics = () => {
  const { data: library } = useLibrary();

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics', library?.id],
    queryFn: async () => {
      if (!library) return null;

      // Last 7 days attendance
      const days: { date: string; users: number }[] = [];
      const revenue: { date: string; amount: number }[] = [];

      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const label = d.toLocaleDateString('en-IN', { weekday: 'short' });

        const { count } = await supabase
          .from('attendance_logs')
          .select('id', { count: 'exact', head: true })
          .eq('library_id', library.id)
          .gte('entry_time', `${dateStr}T00:00:00`)
          .lt('entry_time', `${dateStr}T23:59:59`);

        days.push({ date: label, users: count ?? 0 });

        const { data: rev } = await supabase
          .from('billing_records')
          .select('amount')
          .eq('library_id', library.id)
          .eq('status', 'paid')
          .gte('created_at', `${dateStr}T00:00:00`)
          .lt('created_at', `${dateStr}T23:59:59`);

        revenue.push({
          date: label,
          amount: rev?.reduce((s, r) => s + Number(r.amount), 0) ?? 0,
        });
      }

      // Peak hours (all time)
      const { data: allLogs } = await supabase
        .from('attendance_logs')
        .select('entry_time')
        .eq('library_id', library.id);

      const hourCounts: Record<number, number> = {};
      allLogs?.forEach((log) => {
        const hour = new Date(log.entry_time).getHours();
        hourCounts[hour] = (hourCounts[hour] || 0) + 1;
      });
      const peakHours = Array.from({ length: 16 }, (_, i) => ({
        hour: `${(i + 6).toString().padStart(2, '0')}:00`,
        count: hourCounts[i + 6] || 0,
      }));

      // Summary
      const totalUsers = days.reduce((s, d) => s + d.users, 0);
      const totalRevenue = revenue.reduce((s, r) => s + r.amount, 0);
      const peakHour = Object.entries(hourCounts).sort((a, b) => b[1] - a[1])[0];

      return { days, revenue, peakHours, totalUsers, totalRevenue, peakHour };
    },
    enabled: !!library,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="max-w-lg mx-auto px-4 py-6">
        <h1 className="text-xl font-bold text-foreground mb-6">Analytics</h1>

        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-3 text-center">
              <Users className="w-5 h-5 text-accent mx-auto mb-1" />
              <p className="text-lg font-bold">{analytics?.totalUsers ?? 0}</p>
              <p className="text-[10px] text-muted-foreground">7-Day Users</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-3 text-center">
              <IndianRupee className="w-5 h-5 text-success mx-auto mb-1" />
              <p className="text-lg font-bold">₹{analytics?.totalRevenue ?? 0}</p>
              <p className="text-[10px] text-muted-foreground">7-Day Revenue</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-3 text-center">
              <Clock className="w-5 h-5 text-warning mx-auto mb-1" />
              <p className="text-lg font-bold">
                {analytics?.peakHour ? `${analytics.peakHour[0]}:00` : '--'}
              </p>
              <p className="text-[10px] text-muted-foreground">Peak Hour</p>
            </CardContent>
          </Card>
        </div>

        {/* Daily Users Chart */}
        <Card className="border-0 shadow-sm mb-4">
          <CardContent className="p-4">
            <h3 className="text-sm font-semibold mb-3">Daily Users (7 Days)</h3>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.days ?? []}>
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis hide />
                  <Tooltip />
                  <Bar dataKey="users" fill="hsl(217, 91%, 60%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Revenue Chart */}
        <Card className="border-0 shadow-sm mb-4">
          <CardContent className="p-4">
            <h3 className="text-sm font-semibold mb-3">Revenue Trend (7 Days)</h3>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics?.revenue ?? []}>
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis hide />
                  <Tooltip />
                  <Line type="monotone" dataKey="amount" stroke="hsl(142, 71%, 45%)" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Peak Hours */}
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <h3 className="text-sm font-semibold mb-3">Peak Usage Hours</h3>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.peakHours ?? []}>
                  <XAxis dataKey="hour" tick={{ fontSize: 9 }} interval={2} />
                  <YAxis hide />
                  <Tooltip />
                  <Bar dataKey="count" fill="hsl(38, 92%, 50%)" radius={[4, 4, 0, 0]} />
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

export default Analytics;
