import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Card, CardContent } from '@/components/ui/card';
import AdminLayout from '@/components/AdminLayout';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, LineChart, Line, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';
import { Loader2, Users, IndianRupee, Clock, TrendingUp, Target, UserPlus, ArrowLeft, Activity } from 'lucide-react';
import { useNavigate } from '@/lib/router-compat';
import { motion } from 'framer-motion';

const COLORS = ['hsl(var(--accent))', 'hsl(var(--success))', 'hsl(var(--warning))', 'hsl(var(--destructive))'];

const Analytics = () => {
  const { data: library } = useLibrary();
  const navigate = useNavigate();
  const [range, setRange] = useState<7 | 30 | 90>(7);
  const [activeTab, setActiveTab] = useState<'overview' | 'occupancy' | 'growth' | 'revenue' | 'pnl'>('overview');

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics-pro', library?.id, range],
    queryFn: async () => {
      if (!library) return null;

      const days: { date: string; users: number }[] = [];
      const revenue: { date: string; amount: number }[] = [];
      const occupancy: { date: string; rate: number }[] = [];

      for (let i = range - 1; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const label = range <= 7 ? d.toLocaleDateString('en-IN', { weekday: 'short' }) : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });

        const { count } = await supabase.from('attendance_logs').select('id', { count: 'exact', head: true }).eq('library_id', library.id).gte('entry_time', `${dateStr}T00:00:00`).lt('entry_time', `${dateStr}T23:59:59`);
        days.push({ date: label, users: count ?? 0 });

        const { data: rev } = await supabase.from('billing_records').select('amount').eq('library_id', library.id).eq('status', 'paid').gte('created_at', `${dateStr}T00:00:00`).lt('created_at', `${dateStr}T23:59:59`);
        const dayRevenue = rev?.reduce((s, r) => s + Number(r.amount), 0) ?? 0;
        revenue.push({ date: label, amount: dayRevenue });

        const occ = library.total_seats > 0 ? Math.min(100, Math.round(((count ?? 0) / library.total_seats) * 100)) : 0;
        occupancy.push({ date: label, rate: occ });
      }

      // Peak hours
      const { data: allLogs } = await supabase.from('attendance_logs').select('entry_time').eq('library_id', library.id);
      const hourCounts: Record<number, number> = {};
      allLogs?.forEach((log) => { const hour = new Date(log.entry_time).getHours(); hourCounts[hour] = (hourCounts[hour] || 0) + 1; });
      const peakHours = Array.from({ length: 16 }, (_, i) => ({ hour: `${(i + 6).toString().padStart(2, '0')}:00`, count: hourCounts[i + 6] || 0 }));

      // Member growth
      const growth: { month: string; members: number }[] = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(); d.setMonth(d.getMonth() - i);
        const monthStart = new Date(d.getFullYear(), d.getMonth(), 1).toISOString();
        const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString();
        const { count } = await supabase.from('members').select('id', { count: 'exact', head: true }).eq('library_id', library.id).gte('joined_at', monthStart).lte('joined_at', monthEnd);
        growth.push({ month: d.toLocaleDateString('en-IN', { month: 'short' }), members: count ?? 0 });
      }

      // Revenue breakdown
      const { data: allBilling } = await supabase.from('billing_records').select('billing_type, amount').eq('library_id', library.id).eq('status', 'paid');
      const revByType: Record<string, number> = {};
      allBilling?.forEach(b => { revByType[b.billing_type] = (revByType[b.billing_type] || 0) + Number(b.amount); });
      const revenueBreakdown = Object.entries(revByType).map(([name, value]) => ({ name, value }));

      // ===== Profit & Loss (last 6 months: revenue vs expenses) =====
      const pnl: { month: string; revenue: number; expenses: number; profit: number }[] = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(); d.setMonth(d.getMonth() - i);
        const mStart = new Date(d.getFullYear(), d.getMonth(), 1).toISOString();
        const mEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59).toISOString();
        const [{ data: rev }, { data: exp }] = await Promise.all([
          supabase.from('billing_records').select('amount').eq('library_id', library.id).eq('status', 'paid').gte('created_at', mStart).lte('created_at', mEnd),
          (supabase.from as any)('expenses').select('amount').eq('library_id', library.id).gte('expense_date', mStart.split('T')[0]).lte('expense_date', mEnd.split('T')[0]),
        ]);
        const monthRev = rev?.reduce((s: number, r: any) => s + Number(r.amount), 0) ?? 0;
        const monthExp = (exp || []).reduce((s: number, r: any) => s + Number(r.amount), 0);
        pnl.push({ month: d.toLocaleDateString('en-IN', { month: 'short' }), revenue: monthRev, expenses: monthExp, profit: monthRev - monthExp });
      }

      // Today's summary
      const todayStr = new Date().toISOString().split('T')[0];
      const { count: todayEntries } = await supabase.from('attendance_logs').select('id', { count: 'exact', head: true }).eq('library_id', library.id).gte('entry_time', `${todayStr}T00:00:00`);
      const { count: todayExits } = await supabase.from('attendance_logs').select('id', { count: 'exact', head: true }).eq('library_id', library.id).gte('exit_time', `${todayStr}T00:00:00`).not('exit_time', 'is', null);
      const { count: currentlyInside } = await supabase.from('attendance_logs').select('id', { count: 'exact', head: true }).eq('library_id', library.id).is('exit_time', null);

      // Avg session duration
      const { data: durationLogs } = await supabase.from('attendance_logs').select('duration_minutes').eq('library_id', library.id).not('duration_minutes', 'is', null).limit(100);
      const avgDuration = durationLogs && durationLogs.length > 0
        ? Math.round(durationLogs.reduce((s, l) => s + (l.duration_minutes || 0), 0) / durationLogs.length)
        : 0;

      // Retention
      const { count: activeMembers } = await supabase.from('members').select('id', { count: 'exact', head: true }).eq('library_id', library.id).eq('status', 'active');
      const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
      const { data: recentAttendees } = await supabase.from('attendance_logs').select('member_id').eq('library_id', library.id).gte('entry_time', weekAgo);
      const uniqueRecent = new Set(recentAttendees?.map(a => a.member_id)).size;
      const retentionRate = (activeMembers ?? 0) > 0 ? Math.round((uniqueRecent / (activeMembers ?? 1)) * 100) : 0;

      const totalUsers = days.reduce((s, d) => s + d.users, 0);
      const totalRevenue = revenue.reduce((s, r) => s + r.amount, 0);
      const avgOccupancy = occupancy.length > 0 ? Math.round(occupancy.reduce((s, o) => s + o.rate, 0) / occupancy.length) : 0;
      const totalMembers = growth.reduce((s, g) => s + g.members, 0);

      return { days, revenue, occupancy, peakHours, growth, revenueBreakdown, pnl, totalUsers, totalRevenue, avgOccupancy, totalMembers, todayEntries: todayEntries ?? 0, todayExits: todayExits ?? 0, currentlyInside: currentlyInside ?? 0, avgDuration, retentionRate };
    },
    enabled: !!library,
  });

  if (isLoading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-accent" /></div>;

  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: 'occupancy', label: 'Occupancy' },
    { key: 'growth', label: 'Growth' },
    { key: 'revenue', label: 'Revenue' },
    { key: 'pnl', label: 'P & L' },
  ] as const;

  return (
    <AdminLayout title="Analytics">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-6 md:hidden">
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-muted"><ArrowLeft className="w-5 h-5" /></button>
          <h1 className="text-xl font-bold text-foreground">Pro Analytics</h1>
        </div>

        {/* Today's Summary */}
        <Card className="border-0 shadow-xs mb-5 bg-gradient-to-r from-accent/5 to-primary/5">
          <CardContent className="p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2"><Activity className="w-4 h-4 text-accent" /> Today's Summary</h3>
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center">
                <p className="text-xl font-bold text-foreground">{analytics?.todayEntries ?? 0}</p>
                <p className="text-[10px] text-muted-foreground">Entries</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-foreground">{analytics?.todayExits ?? 0}</p>
                <p className="text-[10px] text-muted-foreground">Exits</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-green-600">{analytics?.currentlyInside ?? 0}</p>
                <p className="text-[10px] text-muted-foreground">Inside Now</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Time Range */}
        <div className="flex rounded-xl bg-muted p-1 gap-1 mb-5">
          {([7, 30, 90] as const).map(r => (
            <button key={r} onClick={() => setRange(r)}
              className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${range === r ? 'bg-card shadow-xs text-foreground' : 'text-muted-foreground'}`}>
              {r} Days
            </button>
          ))}
        </div>

        {/* Tab Toggle */}
        <div className="flex rounded-xl bg-muted p-1 gap-1 mb-6 overflow-x-auto">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setActiveTab(t.key)}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${activeTab === t.key ? 'bg-accent text-accent-foreground shadow-xs' : 'text-muted-foreground'}`}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { icon: Users, label: `${range}-Day Users`, value: analytics?.totalUsers ?? 0, color: 'text-accent', bg: 'from-accent/10 to-accent/5' },
            { icon: IndianRupee, label: `${range}-Day Revenue`, value: `₹${analytics?.totalRevenue ?? 0}`, color: 'text-green-500', bg: 'from-green-500/10 to-green-500/5' },
            { icon: Target, label: 'Retention Rate', value: `${analytics?.retentionRate ?? 0}%`, color: 'text-orange-500', bg: 'from-orange-500/10 to-orange-500/5' },
            { icon: Clock, label: 'Avg Session', value: `${analytics?.avgDuration ?? 0}m`, color: 'text-blue-500', bg: 'from-blue-500/10 to-blue-500/5' },
          ].map((card, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="border-0 shadow-xs overflow-hidden">
                <CardContent className={`p-4 bg-gradient-to-br ${card.bg}`}>
                  <card.icon className={`w-5 h-5 ${card.color} mb-2`} />
                  <p className="text-xl font-bold text-foreground">{card.value}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{card.label}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Charts */}
        {activeTab === 'overview' && (
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="border-0 shadow-xs"><CardContent className="p-4">
              <h3 className="text-sm font-semibold mb-3">Daily Users</h3>
              <div className="h-44"><ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.days ?? []}><XAxis dataKey="date" tick={{ fontSize: 10 }} /><YAxis hide /><Tooltip /><Bar dataKey="users" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} /></BarChart>
              </ResponsiveContainer></div>
            </CardContent></Card>
            <Card className="border-0 shadow-xs"><CardContent className="p-4">
              <h3 className="text-sm font-semibold mb-3">Peak Hours</h3>
              <div className="h-44"><ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.peakHours ?? []}><XAxis dataKey="hour" tick={{ fontSize: 8 }} interval={2} /><YAxis hide /><Tooltip /><Bar dataKey="count" fill="hsl(var(--warning))" radius={[4, 4, 0, 0]} /></BarChart>
              </ResponsiveContainer></div>
            </CardContent></Card>
          </div>
        )}

        {activeTab === 'occupancy' && (
          <Card className="border-0 shadow-xs"><CardContent className="p-4">
            <h3 className="text-sm font-semibold mb-3">Daily Occupancy Rate (%)</h3>
            <div className="h-56"><ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics?.occupancy ?? []}>
                <XAxis dataKey="date" tick={{ fontSize: 10 }} /><YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v: number) => `${v}%`} />
                <Area type="monotone" dataKey="rate" stroke="hsl(var(--accent))" fill="hsl(var(--accent))" fillOpacity={0.15} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer></div>
          </CardContent></Card>
        )}

        {activeTab === 'growth' && (
          <Card className="border-0 shadow-xs"><CardContent className="p-4">
            <h3 className="text-sm font-semibold mb-3">Member Growth (6 Months)</h3>
            <div className="h-56"><ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics?.growth ?? []}>
                <XAxis dataKey="month" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Line type="monotone" dataKey="members" stroke="hsl(var(--accent))" strokeWidth={2} dot={{ r: 4, fill: 'hsl(var(--accent))' }} />
              </LineChart>
            </ResponsiveContainer></div>
          </CardContent></Card>
        )}

        {activeTab === 'revenue' && (
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="border-0 shadow-xs"><CardContent className="p-4">
              <h3 className="text-sm font-semibold mb-3">Revenue Trend</h3>
              <div className="h-48"><ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics?.revenue ?? []}>
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} /><YAxis hide /><Tooltip />
                  <Line type="monotone" dataKey="amount" stroke="hsl(var(--success))" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer></div>
            </CardContent></Card>
            <Card className="border-0 shadow-xs"><CardContent className="p-4">
              <h3 className="text-sm font-semibold mb-3">Revenue Breakdown</h3>
              <div className="h-48"><ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={analytics?.revenueBreakdown ?? []} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} innerRadius={40} paddingAngle={3} label={({ name }) => name}>
                    {(analytics?.revenueBreakdown ?? []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => `₹${v}`} />
                </PieChart>
              </ResponsiveContainer></div>
            </CardContent></Card>
          </div>
        )}

        {activeTab === 'pnl' && (
          <Card className="border-0 shadow-xs"><CardContent className="p-4">
            <h3 className="text-sm font-semibold mb-1">Profit & Loss (6 Months)</h3>
            <p className="text-[10px] text-muted-foreground mb-3">Revenue from paid bills vs tracked expenses</p>
            <div className="h-64"><ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.pnl ?? []}>
                <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v: number) => `₹${v}`} />
                <Bar dataKey="revenue" fill="hsl(var(--success, var(--accent)))" radius={[4, 4, 0, 0]} name="Revenue" />
                <Bar dataKey="expenses" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} name="Expenses" />
                <Bar dataKey="profit" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} name="Profit" />
              </BarChart>
            </ResponsiveContainer></div>
            <div className="grid grid-cols-3 gap-2 mt-3 text-center">
              {(() => {
                const totals = (analytics?.pnl ?? []).reduce((acc, m) => ({ rev: acc.rev + m.revenue, exp: acc.exp + m.expenses, profit: acc.profit + m.profit }), { rev: 0, exp: 0, profit: 0 });
                return (
                  <>
                    <div className="p-2 rounded-lg bg-green-500/10"><p className="text-[10px] text-muted-foreground">Revenue</p><p className="text-sm font-bold text-green-600">₹{totals.rev}</p></div>
                    <div className="p-2 rounded-lg bg-destructive/10"><p className="text-[10px] text-muted-foreground">Expenses</p><p className="text-sm font-bold text-destructive">₹{totals.exp}</p></div>
                    <div className={`p-2 rounded-lg ${totals.profit >= 0 ? 'bg-accent/10' : 'bg-destructive/20'}`}><p className="text-[10px] text-muted-foreground">Net</p><p className={`text-sm font-bold ${totals.profit >= 0 ? 'text-accent' : 'text-destructive'}`}>₹{totals.profit}</p></div>
                  </>
                );
              })()}
            </div>
          </CardContent></Card>
        )}
      </div>
    </AdminLayout>
  );
};

export default Analytics;
