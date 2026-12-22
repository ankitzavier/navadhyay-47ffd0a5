import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { ArrowLeft, Plus, BookOpen, Flame, TrendingUp, Clock, BarChart3, Target, Trophy, PartyPopper, Timer, WifiOff, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format, subDays, isToday, parseISO } from 'date-fns';
// Full-page layout, no bottom nav
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { motion } from 'framer-motion';
import { queueLog, getQueue, flushPending } from '@/lib/offlineStudy';

const StudyTracker = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showLogDialog, setShowLogDialog] = useState(false);
  const [showGoalDialog, setShowGoalDialog] = useState(false);
  const [hours, setHours] = useState('');
  const [subject, setSubject] = useState('');
  const [notes, setNotes] = useState('');
  const [tab, setTab] = useState('weekly');
  const [goalInput, setGoalInput] = useState('');

  const weeklyGoal = Number((profile as any)?.weekly_study_goal) || 0;

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['study-logs', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('study_logs')
        .select('*')
        .eq('user_id', user!.id)
        .order('date', { ascending: false })
        .limit(90);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const [pendingCount, setPendingCount] = useState<number>(() => getQueue().length);
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  // Online/offline + initial flush
  useEffect(() => {
    const onOnline = async () => {
      setOnline(true);
      if (!user) return;
      const { logs } = await flushPending(user.id);
      setPendingCount(getQueue().length);
      if (logs > 0) {
        queryClient.invalidateQueries({ queryKey: ['study-logs', user.id] });
        toast.success(`${logs} offline log${logs > 1 ? 's' : ''} synced ☁︎`);
      }
    };
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    if (online && user) {
      flushPending(user.id).then(({ logs }) => {
        setPendingCount(getQueue().length);
        if (logs > 0) queryClient.invalidateQueries({ queryKey: ['study-logs', user.id] });
      });
    }
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [user, queryClient, online]);

  const todayLog = useMemo(() => logs.find(l => l.date === format(new Date(), 'yyyy-MM-dd')), [logs]);

  const upsertMutation = useMutation({
    mutationFn: async () => {
      const h = parseFloat(hours);
      if (isNaN(h) || h < 0 || h > 24) throw new Error('Enter valid hours (0-24)');
      const today = format(new Date(), 'yyyy-MM-dd');
      // If offline, queue and return offline marker
      if (!navigator.onLine) {
        queueLog({ date: today, hours: h, subject: subject || null, notes: notes || null });
        return { offline: true };
      }
      try {
        if (todayLog) {
          const { error } = await supabase.from('study_logs').update({ hours: h, subject: subject || null, notes: notes || null }).eq('id', todayLog.id);
          if (error) throw error;
        } else {
          const { error } = await supabase.from('study_logs').insert({ user_id: user!.id, date: today, hours: h, subject: subject || null, notes: notes || null });
          if (error) throw error;
        }
        return { offline: false };
      } catch (err) {
        // Network failure → fall back to queue
        queueLog({ date: today, hours: h, subject: subject || null, notes: notes || null });
        return { offline: true };
      }
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['study-logs'] });
      if (res?.offline) {
        toast.success('Saved offline ☁︎ — will sync when online');
        setPendingCount(getQueue().length);
      } else {
        toast.success(todayLog ? "Updated today's log!" : 'Study hours logged!');
      }
      setShowLogDialog(false);
      setHours(''); setSubject(''); setNotes('');
    },
    onError: (err: any) => toast.error(err.message),
  });

  const goalMutation = useMutation({
    mutationFn: async () => {
      const g = parseFloat(goalInput);
      if (isNaN(g) || g <= 0 || g > 168) throw new Error('Enter valid hours (1-168)');
      const { error } = await supabase.from('profiles').update({ weekly_study_goal: g } as any).eq('user_id', user!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast.success('Weekly goal set! 🎯');
      setShowGoalDialog(false);
    },
    onError: (err: any) => toast.error(err.message),
  });

  // Merge any locally queued (offline) logs so charts reflect them immediately.
  const mergedLogs = useMemo(() => {
    const queued = getQueue();
    if (queued.length === 0) return logs;
    const map = new Map<string, any>(logs.map(l => [l.date, l]));
    for (const q of queued) {
      const existing = map.get(q.date);
      map.set(q.date, existing ? { ...existing, hours: q.hours, subject: q.subject, notes: q.notes } : { id: `local-${q.date}`, date: q.date, hours: q.hours, subject: q.subject, notes: q.notes });
    }
    return Array.from(map.values());
  }, [logs, pendingCount]);

  const weeklyData = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = subDays(new Date(), 6 - i);
      const dateStr = format(d, 'yyyy-MM-dd');
      const log = mergedLogs.find(l => l.date === dateStr);
      return { day: format(d, 'EEE'), date: dateStr, hours: Number(log?.hours || 0), isToday: isToday(d) };
    });
  }, [mergedLogs]);

  const monthlyData = useMemo(() => {
    return Array.from({ length: 30 }, (_, i) => {
      const d = subDays(new Date(), 29 - i);
      const dateStr = format(d, 'yyyy-MM-dd');
      const log = mergedLogs.find(l => l.date === dateStr);
      return { day: format(d, 'd MMM'), hours: Number(log?.hours || 0) };
    });
  }, [mergedLogs]);

  const stats = useMemo(() => {
    const weekHours = weeklyData.reduce((s, d) => s + d.hours, 0);
    const avgDaily = weekHours / 7;
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 90; i++) {
      const d = format(subDays(today, i), 'yyyy-MM-dd');
      if (logs.find(l => l.date === d && Number(l.hours) > 0)) streak++;
      else break;
    }
    const totalAll = logs.reduce((s, l) => s + Number(l.hours), 0);
    return { weekHours: weekHours.toFixed(1), avgDaily: avgDaily.toFixed(1), streak, totalAll: totalAll.toFixed(0) };
  }, [weeklyData, logs]);

  const goalProgress = weeklyGoal > 0 ? Math.min((parseFloat(stats.weekHours) / weeklyGoal) * 100, 100) : 0;
  const goalMet = weeklyGoal > 0 && parseFloat(stats.weekHours) >= weeklyGoal;

  const openLogDialog = () => {
    if (todayLog) { setHours(String(todayLog.hours)); setSubject(todayLog.subject || ''); setNotes(todayLog.notes || ''); }
    else { setHours(''); setSubject(''); setNotes(''); }
    setShowLogDialog(true);
  };

  return (
    <div className="min-h-screen bg-background pb-6">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b px-4 py-3">
        <div className="flex items-center gap-3 max-w-2xl mx-auto">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <div className="flex-1">
            <h1 className="text-lg font-bold">Study Tracker</h1>
            <p className="text-xs text-muted-foreground">Track your daily study progress</p>
          </div>
          <Button size="sm" onClick={openLogDialog} className="gap-1"><Plus className="w-4 h-4" /> Log Today</Button>
        </div>
      </div>

      <div className="px-4 py-4 space-y-4 max-w-2xl mx-auto">
        {/* Weekly Goal Section */}
        <Card className={`border-0 shadow-xs ${goalMet ? 'bg-gradient-to-r from-green-500/10 to-emerald-500/5' : 'bg-gradient-to-r from-accent/10 to-accent/5'}`}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Target className={`w-5 h-5 ${goalMet ? 'text-green-500' : 'text-accent'}`} />
                <h3 className="text-sm font-semibold text-foreground">Weekly Goal</h3>
              </div>
              <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => { setGoalInput(String(weeklyGoal || '')); setShowGoalDialog(true); }}>
                {weeklyGoal > 0 ? 'Edit' : 'Set Goal'}
              </Button>
            </div>
            {weeklyGoal > 0 ? (
              <>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-2xl font-bold text-foreground">{stats.weekHours}</span>
                  <span className="text-sm text-muted-foreground">/ {weeklyGoal}h</span>
                  {goalMet && (
                    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="ml-2 text-lg">
                      🎉
                    </motion.span>
                  )}
                </div>
                <Progress value={goalProgress} className="h-3 mb-1" />
                <p className="text-[10px] text-muted-foreground">
                  {goalMet ? '🏆 Goal achieved! Amazing work!' : `${(weeklyGoal - parseFloat(stats.weekHours)).toFixed(1)}h remaining this week`}
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Set a weekly study goal to track your progress!</p>
            )}
          </CardContent>
        </Card>

        {/* Focus Timer CTA — opens the standalone full-page experience */}
        <Card
          className="border-0 shadow-xs bg-gradient-to-r from-emerald-500/10 to-sky-500/10 cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => navigate('/student/study-timer')}
        >
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0">
              <Timer className="w-6 h-6 text-emerald-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">Focus Timer 🌱</p>
              <p className="text-[11px] text-muted-foreground">2-hour Pomodoro · grow your plant · works offline</p>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
          </CardContent>
        </Card>

        {/* Offline status banner */}
        {(!online || pendingCount > 0) && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-400 text-xs">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span className="flex-1">
              {!online ? 'Offline mode — your logs save locally' : `${pendingCount} log${pendingCount > 1 ? 's' : ''} waiting to sync`}
            </span>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className="border-accent/20">
            <CardContent className="p-3 text-center">
              <Clock className="w-5 h-5 mx-auto text-accent mb-1" />
              <p className="text-2xl font-bold">{stats.weekHours}</p>
              <p className="text-[10px] text-muted-foreground">Hours This Week</p>
            </CardContent>
          </Card>
          <Card className="border-orange-500/20">
            <CardContent className="p-3 text-center">
              <Flame className="w-5 h-5 mx-auto text-orange-500 mb-1" />
              <p className="text-2xl font-bold">{stats.streak}</p>
              <p className="text-[10px] text-muted-foreground">Day Streak 🔥</p>
            </CardContent>
          </Card>
          <Card className="border-green-500/20">
            <CardContent className="p-3 text-center">
              <TrendingUp className="w-5 h-5 mx-auto text-green-500 mb-1" />
              <p className="text-2xl font-bold">{stats.avgDaily}</p>
              <p className="text-[10px] text-muted-foreground">Avg Daily Hours</p>
            </CardContent>
          </Card>
          <Card className="border-blue-500/20">
            <CardContent className="p-3 text-center">
              <BookOpen className="w-5 h-5 mx-auto text-blue-500 mb-1" />
              <p className="text-2xl font-bold">{stats.totalAll}</p>
              <p className="text-[10px] text-muted-foreground">Total Hours Logged</p>
            </CardContent>
          </Card>
        </div>

        {/* Today's Status */}
        {todayLog && (
          <Card className="bg-accent/5 border-accent/20">
            <CardContent className="p-3 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
                <CheckIcon className="w-5 h-5 text-accent" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">Today: {Number(todayLog.hours)}h studied</p>
                {todayLog.subject && <p className="text-xs text-muted-foreground">{todayLog.subject}</p>}
              </div>
              <Button variant="outline" size="sm" onClick={openLogDialog}>Edit</Button>
            </CardContent>
          </Card>
        )}

        {/* Charts */}
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full">
            <TabsTrigger value="weekly" className="flex-1">Weekly</TabsTrigger>
            <TabsTrigger value="monthly" className="flex-1">Monthly</TabsTrigger>
          </TabsList>
          <TabsContent value="weekly">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><BarChart3 className="w-4 h-4" /> Last 7 Days</CardTitle></CardHeader>
              <CardContent className="p-2">
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={weeklyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip contentStyle={{ background: 'hsl(var(--background))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }} formatter={(v: number) => [`${v}h`, 'Study Hours']} />
                    <Bar dataKey="hours" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="monthly">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><TrendingUp className="w-4 h-4" /> Last 30 Days</CardTitle></CardHeader>
              <CardContent className="p-2">
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="day" tick={{ fontSize: 9 }} interval={4} stroke="hsl(var(--muted-foreground))" />
                    <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip contentStyle={{ background: 'hsl(var(--background))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }} formatter={(v: number) => [`${v}h`, 'Study Hours']} />
                    <Area type="monotone" dataKey="hours" stroke="hsl(var(--accent))" fill="hsl(var(--accent)/0.2)" />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Recent Logs */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Recent Logs</CardTitle></CardHeader>
          <CardContent className="p-2 space-y-2">
            {logs.slice(0, 10).map(log => (
              <div key={log.id} className="flex items-center gap-3 p-2 rounded-lg bg-muted/30">
                <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center text-xs font-bold text-accent">{Number(log.hours)}h</div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium">{format(parseISO(log.date), 'EEE, d MMM yyyy')}</p>
                  {log.subject && <p className="text-[10px] text-muted-foreground truncate">{log.subject}</p>}
                </div>
              </div>
            ))}
            {logs.length === 0 && !isLoading && <p className="text-center text-xs text-muted-foreground py-4">No study logs yet. Start logging!</p>}
          </CardContent>
        </Card>
      </div>

      {/* Log Dialog */}
      <Dialog open={showLogDialog} onOpenChange={setShowLogDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{todayLog ? 'Update Today\'s Log' : 'Log Study Hours'}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label className="text-xs">Hours Studied *</Label><Input type="number" min="0" max="24" step="0.5" placeholder="e.g. 3.5" value={hours} onChange={e => setHours(e.target.value)} /></div>
            <div><Label className="text-xs">Subject (optional)</Label><Input placeholder="e.g. Mathematics, Physics" value={subject} onChange={e => setSubject(e.target.value)} /></div>
            <div><Label className="text-xs">Notes (optional)</Label><Input placeholder="What did you study?" value={notes} onChange={e => setNotes(e.target.value)} /></div>
            <Button className="w-full" onClick={() => upsertMutation.mutate()} disabled={upsertMutation.isPending || !hours}>
              {upsertMutation.isPending ? 'Saving...' : todayLog ? 'Update Log' : 'Save Log'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Goal Dialog */}
      <Dialog open={showGoalDialog} onOpenChange={setShowGoalDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>🎯 Set Weekly Goal</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">How many hours do you want to study per week?</p>
            <div className="flex gap-2">
              {[10, 15, 20, 30].map(h => (
                <Button key={h} variant={goalInput === String(h) ? 'default' : 'outline'} size="sm" onClick={() => setGoalInput(String(h))}>{h}h</Button>
              ))}
            </div>
            <div>
              <Label className="text-xs">Custom hours</Label>
              <Input type="number" min="1" max="168" placeholder="e.g. 25" value={goalInput} onChange={e => setGoalInput(e.target.value)} />
            </div>
            <Button className="w-full" onClick={() => goalMutation.mutate()} disabled={goalMutation.isPending || !goalInput}>
              {goalMutation.isPending ? 'Saving...' : 'Set Goal 🎯'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const CheckIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

export default StudyTracker;
