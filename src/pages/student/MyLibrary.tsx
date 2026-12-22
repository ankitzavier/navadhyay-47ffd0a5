import { useState, useCallback } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BookOpen, Calendar, Clock, ChevronDown, ChevronUp, ArrowLeft, ChevronLeft, ChevronRight, Megaphone, QrCode, Timer, ShoppingBag, Inbox } from 'lucide-react';
import StudentBottomNav from '@/components/StudentBottomNav';
import PullToRefreshIndicator from '@/components/PullToRefreshIndicator';
import { QRCodeSVG } from 'qrcode.react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths } from 'date-fns';
import { usePullToRefresh, triggerHaptic } from '@/hooks/usePullToRefresh';

const MyLibrary = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(new Date());

  // Memberships
  const { data: memberships, isLoading } = useQuery({
    queryKey: ['my-memberships', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('student_memberships')
        .select('*, libraries(name, address, opening_time, closing_time)')
        .eq('student_user_id', user!.id)
        .order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!user,
  });

  // Announcements
  const { data: announcements = [] } = useQuery({
    queryKey: ['hub-announcements', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const { data } = await supabase
        .from('messages')
        .select('id, text, created_at, sender_id, library_id')
        .eq('receiver_id', user.id)
        .like('text', '📢%')
        .gte('created_at', thirtyDaysAgo.toISOString())
        .order('created_at', { ascending: false })
        .limit(20);
      if (!data?.length) return [];
      const libIds = [...new Set(data.map(m => m.library_id))];
      const { data: libs } = await supabase.from('libraries').select('id, name').in('id', libIds);
      return data.map(m => ({
        ...m,
        libraryName: libs?.find(l => l.id === m.library_id)?.name || 'Library',
      }));
    },
    enabled: !!user,
  });

  // Attendance for expanded membership
  const { data: attendanceLogs } = useQuery({
    queryKey: ['my-attendance', expandedId, format(calendarMonth, 'yyyy-MM')],
    queryFn: async () => {
      if (!expandedId) return [];
      const membership = memberships?.find((m: any) => m.id === expandedId);
      if (!membership) return [];
      const { data: member } = await supabase.from('members').select('id')
        .eq('unique_code', membership.unique_code).eq('library_id', membership.library_id).maybeSingle();
      if (!member) return [];
      const from = format(startOfMonth(calendarMonth), 'yyyy-MM-dd') + 'T00:00:00';
      const to = format(endOfMonth(calendarMonth), 'yyyy-MM-dd') + 'T23:59:59';
      const { data } = await supabase.from('attendance_logs').select('*')
        .eq('member_id', member.id).gte('entry_time', from).lte('entry_time', to).order('entry_time', { ascending: false });
      return data || [];
    },
    enabled: !!expandedId,
  });

  const approved = memberships?.filter((m: any) => m.status === 'approved') || [];
  const pending = memberships?.filter((m: any) => m.status === 'pending') || [];

  const daysInMonth = eachDayOfInterval({ start: startOfMonth(calendarMonth), end: endOfMonth(calendarMonth) });
  const attendedDates = new Set((attendanceLogs || []).map((l: any) => format(new Date(l.entry_time), 'yyyy-MM-dd')));

  const quickActions = [
    { icon: QrCode, label: 'Scan QR', color: 'bg-accent/10 text-accent', action: () => navigate('/student/scanner') },
    { icon: Timer, label: 'Study Timer', color: 'bg-red-500/10 text-red-600', action: () => navigate('/student/study-tracker') },
    { icon: ShoppingBag, label: 'Listings', color: 'bg-purple-500/10 text-purple-600', action: () => navigate('/student/listings') },
    { icon: BookOpen, label: 'Marketplace', color: 'bg-green-500/10 text-green-600', action: () => navigate('/student/explore') },
  ];

  const handleRefresh = useCallback(async () => {
    await Promise.all([
      queryClient.refetchQueries({ queryKey: ['my-memberships', user?.id], type: 'active' }),
      queryClient.refetchQueries({ queryKey: ['hub-announcements', user?.id], type: 'active' }),
      queryClient.refetchQueries({ queryKey: ['my-attendance'], type: 'active' }),
    ]);
    triggerHaptic(30);
  }, [queryClient, user?.id]);
  const { isRefreshing, pullDistance, threshold } = usePullToRefresh(handleRefresh);

  return (
    <div className="min-h-screen bg-background pb-20">
      <PullToRefreshIndicator pullDistance={pullDistance} isRefreshing={isRefreshing} threshold={threshold} />
      <div className="px-4 pt-6 max-w-lg mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <div>
            <h1 className="text-xl font-bold text-foreground">My Hub</h1>
            <p className="text-sm text-muted-foreground">Announcements, memberships & activity</p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-4 gap-2 mb-6">
          {quickActions.map(({ icon: Icon, label, color, action }) => (
            <button key={label} onClick={action} className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-card border border-border hover:shadow-xs transition-all">
              <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center`}>
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-medium text-foreground">{label}</span>
            </button>
          ))}
        </div>

        {/* Announcements */}
        {announcements.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <Megaphone className="w-4 h-4 text-accent" />
              <h2 className="text-sm font-semibold text-foreground">Announcements</h2>
              <Badge variant="secondary" className="text-[10px] ml-auto">{announcements.length} new</Badge>
            </div>
            <div className="space-y-2">
              {announcements.map((a: any) => (
                <motion.div key={a.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                  <Card className="border-0 shadow-xs">
                    <CardContent className="p-3">
                      <div className="flex items-start gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0 mt-0.5">
                          <Megaphone className="w-4 h-4 text-accent" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-accent">{a.libraryName}</p>
                          <p className="text-sm text-foreground mt-0.5">{a.text.replace('📢 ', '').replace('📢', '')}</p>
                          <p className="text-[10px] text-muted-foreground mt-1">
                            {format(new Date(a.created_at), 'MMM d, h:mm a')}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Memberships */}
        <div className="flex items-center gap-2 mb-3">
          <BookOpen className="w-4 h-4 text-accent" />
          <h2 className="text-sm font-semibold text-foreground">Memberships</h2>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>
        ) : memberships?.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12">
            <Inbox className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground mb-1">No memberships yet</p>
            <p className="text-xs text-muted-foreground mb-4">Browse and join a library from Discover</p>
            <Button size="sm" onClick={() => navigate('/student/explore?filter=libraries')}>Browse Libraries</Button>
          </motion.div>
        ) : (
          <>
            {approved.length > 0 && (
              <div className="space-y-4 mb-6">
                {approved.map((m: any, i: number) => (
                  <motion.div key={m.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                    <Card className="border-0 shadow-md overflow-hidden">
                      <div className="bg-gradient-to-r from-accent to-accent/80 p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-accent-foreground">
                            <BookOpen className="w-5 h-5" />
                            <span className="font-bold">{m.libraries?.name || 'Library'}</span>
                          </div>
                          <Badge className="bg-accent-foreground/20 text-accent-foreground border-0 text-[10px]">Active</Badge>
                        </div>
                      </div>
                      <CardContent className="p-4">
                        <button onClick={() => { setExpandedId(expandedId === m.id ? null : m.id); setCalendarMonth(new Date()); }}
                          className="w-full flex items-center justify-between py-2 text-sm text-muted-foreground">
                          <span>Tap to {expandedId === m.id ? 'hide' : 'show'} details</span>
                          {expandedId === m.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>

                        <AnimatePresence>
                          {expandedId === m.id && (
                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                              <div className="flex flex-col items-center py-4">
                                <div className="bg-background p-3 rounded-xl shadow-inner">
                                  <QRCodeSVG value={m.unique_code} size={120} />
                                </div>
                                <p className="text-sm font-mono text-muted-foreground mt-2 bg-muted px-3 py-1 rounded-lg">#{m.unique_code}</p>
                              </div>
                              <div className="grid grid-cols-3 gap-2 mb-4">
                                <div className="p-2.5 rounded-xl bg-muted/50 text-center">
                                  <p className="text-xs text-muted-foreground">Start</p>
                                  <p className="text-xs font-medium text-foreground">{m.start_date || '-'}</p>
                                </div>
                                <div className="p-2.5 rounded-xl bg-muted/50 text-center">
                                  <p className="text-xs text-muted-foreground">Expires</p>
                                  <p className="text-xs font-medium text-foreground">{m.end_date || '-'}</p>
                                </div>
                                <div className="p-2.5 rounded-xl bg-muted/50 text-center">
                                  <p className="text-xs text-muted-foreground">Days</p>
                                  <p className="text-xs font-medium text-foreground">{attendanceLogs?.length || 0}</p>
                                </div>
                              </div>
                              <div className="border border-border rounded-xl p-3 mb-3">
                                <div className="flex items-center justify-between mb-2">
                                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setCalendarMonth(subMonths(calendarMonth, 1))}><ChevronLeft className="w-3 h-3" /></Button>
                                  <span className="text-xs font-semibold text-foreground">{format(calendarMonth, 'MMMM yyyy')}</span>
                                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setCalendarMonth(addMonths(calendarMonth, 1))}><ChevronRight className="w-3 h-3" /></Button>
                                </div>
                                <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
                                  {daysInMonth.map(day => {
                                    const dateStr = format(day, 'yyyy-MM-dd');
                                    const attended = attendedDates.has(dateStr);
                                    const isPast = day < new Date() && !isSameDay(day, new Date());
                                    return (
                                      <div key={dateStr} className={`flex flex-col items-center min-w-[32px] py-1.5 rounded-lg text-[10px] ${
                                        attended ? 'bg-green-500/15 text-green-600' :
                                        isPast ? 'bg-red-500/10 text-red-400' :
                                        'text-muted-foreground'
                                      }`}>
                                        <span>{format(day, 'EEE').charAt(0)}</span>
                                        <span className="text-xs font-medium">{format(day, 'd')}</span>
                                        {attended && <div className="w-1 h-1 rounded-full bg-green-500 mt-0.5" />}
                                      </div>
                                    );
                                  })}
                                </div>
                                <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground">
                                  <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-green-500" /> Present</span>
                                  <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-400" /> Absent</span>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {expandedId !== m.id && (
                          <div className="grid grid-cols-2 gap-2 mt-2">
                            <div className="p-3 rounded-xl bg-muted/50">
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1"><Calendar className="w-3 h-3" /> Start</div>
                              <p className="text-sm font-medium text-foreground">{m.start_date || '-'}</p>
                            </div>
                            <div className="p-3 rounded-xl bg-muted/50">
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1"><Clock className="w-3 h-3" /> Expires</div>
                              <p className="text-sm font-medium text-foreground">{m.end_date || '-'}</p>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}

            {pending.length > 0 && (
              <>
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Pending Approval</h2>
                <div className="space-y-3">
                  {pending.map((m: any) => (
                    <Card key={m.id} className="border-0 shadow-xs">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <BookOpen className="w-4 h-4 text-orange-500" />
                            <span className="font-medium text-foreground">{m.libraries?.name || 'Library'}</span>
                          </div>
                          <Badge variant="secondary" className="text-[10px]">⏳ Pending</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">Waiting for library admin approval</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
      <StudentBottomNav />
    </div>
  );
};

export default MyLibrary;
