import { useState, useEffect } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths, getDay } from 'date-fns';
import AdminLayout from '@/components/AdminLayout';

interface AttendanceLog {
  id: string;
  entry_time: string;
  exit_time: string | null;
  duration_minutes: number | null;
  seat_number: number | null;
  member: { name: string; phone: string } | null;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const AttendanceHistory = () => {
  const { data: library } = useLibrary();
  const navigate = useNavigate();
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMember, setSelectedMember] = useState<string>('all');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  useEffect(() => {
    if (!library) return;
    supabase.from('members').select('id, name, phone').eq('library_id', library.id).order('name').then(({ data }) => setMembers(data || []));
  }, [library]);

  useEffect(() => {
    if (!library) return;
    const fetchLogs = async () => {
      setLoading(true);
      const from = format(startOfMonth(currentMonth), 'yyyy-MM-dd') + 'T00:00:00';
      const to = format(endOfMonth(currentMonth), 'yyyy-MM-dd') + 'T23:59:59';
      let query = supabase.from('attendance_logs').select('id, entry_time, exit_time, duration_minutes, seat_number, member_id').eq('library_id', library.id).gte('entry_time', from).lte('entry_time', to).order('entry_time', { ascending: false }).limit(500);
      if (selectedMember !== 'all') query = query.eq('member_id', selectedMember);
      const { data } = await query;
      if (!data) { setLogs([]); setLoading(false); return; }
      const memberIds = [...new Set(data.map(d => d.member_id))];
      const { data: mems } = await supabase.from('members').select('id, name, phone').in('id', memberIds);
      const memberMap = new Map((mems || []).map(m => [m.id, m]));
      setLogs(data.map(d => ({ ...d, member: memberMap.get(d.member_id) || null })));
      setLoading(false);
    };
    fetchLogs();
  }, [library, currentMonth, selectedMember]);

  const daysInMonth = eachDayOfInterval({ start: startOfMonth(currentMonth), end: endOfMonth(currentMonth) });
  const attendedDates = new Set(logs.map(l => format(new Date(l.entry_time), 'yyyy-MM-dd')));
  const dayLogs = logs.filter(l => isSameDay(new Date(l.entry_time), selectedDate));
  const firstDayOffset = getDay(startOfMonth(currentMonth));

  const exportCSV = () => {
    const rows = [['Name', 'Entry', 'Exit', 'Duration (min)', 'Seat']];
    logs.forEach(l => rows.push([l.member?.name || '', format(new Date(l.entry_time), 'yyyy-MM-dd HH:mm'), l.exit_time ? format(new Date(l.exit_time), 'yyyy-MM-dd HH:mm') : '', String(l.duration_minutes ?? ''), String(l.seat_number ?? '')]));
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `attendance_${format(currentMonth, 'yyyy-MM')}.csv`; a.click();
  };

  return (
    <AdminLayout title="Attendance History">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-5">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0"><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground flex-1">Attendance History</h1>
          <Button variant="outline" size="sm" className="gap-1" onClick={exportCSV}><Download className="w-4 h-4" /> Export</Button>
        </div>

        {/* Member Selector */}
        <Select value={selectedMember} onValueChange={setSelectedMember}>
          <SelectTrigger className="h-11 rounded-xl mb-4"><SelectValue placeholder="All Students" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Students</SelectItem>
            {members.map(m => <SelectItem key={m.id} value={m.id}>{m.name} ({m.phone})</SelectItem>)}
          </SelectContent>
        </Select>

        {/* Vertical Grid Calendar */}
        <Card className="border-0 shadow-xs mb-4">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}><ChevronLeft className="w-4 h-4" /></Button>
              <span className="font-semibold text-foreground">{format(currentMonth, 'MMMM yyyy')}</span>
              <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}><ChevronRight className="w-4 h-4" /></Button>
            </div>
            {/* Weekday headers */}
            <div className="grid grid-cols-7 gap-1 mb-1">
              {WEEKDAYS.map(d => (
                <div key={d} className="text-center text-[10px] font-semibold text-muted-foreground py-1">{d}</div>
              ))}
            </div>
            {/* Calendar grid */}
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: firstDayOffset }).map((_, i) => (
                <div key={`empty-${i}`} className="aspect-square" />
              ))}
              {daysInMonth.map(day => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const attended = attendedDates.has(dateStr);
                const isSelected = isSameDay(day, selectedDate);
                const isToday = isSameDay(day, new Date());
                return (
                  <button key={dateStr} onClick={() => setSelectedDate(day)}
                    className={`aspect-square rounded-lg flex flex-col items-center justify-center text-xs font-medium transition-all ${
                      isSelected ? 'bg-accent text-accent-foreground shadow-xs' :
                      attended ? 'bg-green-500/15 text-green-700 dark:text-green-400' :
                      isToday ? 'bg-muted text-foreground ring-1 ring-accent/30' :
                      'text-muted-foreground hover:bg-muted/50'
                    }`}>
                    <span>{format(day, 'd')}</span>
                    {attended && !isSelected && <div className="w-1 h-1 rounded-full bg-green-500 mt-0.5" />}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Day Logs */}
        <div className="mb-2">
          <h3 className="text-sm font-semibold text-muted-foreground mb-2">{format(selectedDate, 'EEEE, MMM d')} — {dayLogs.length} record{dayLogs.length !== 1 ? 's' : ''}</h3>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>
        ) : dayLogs.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">No records for this date</div>
        ) : (
          <div className="space-y-2">
            {dayLogs.map((log) => (
              <Card key={log.id} className="border-0 shadow-xs">
                <CardContent className="p-3 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center text-xs font-bold text-accent shrink-0">
                      {(log.member?.name || 'U')[0]}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{log.member?.name || 'Unknown'}</p>
                      {log.seat_number && <span className="text-[10px] bg-accent/10 text-accent px-1.5 py-0.5 rounded-full">Seat {log.seat_number}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-medium text-green-600 bg-green-500/10 px-2 py-1 rounded-full">
                      {format(new Date(log.entry_time), 'hh:mm a')}
                    </span>
                    {log.exit_time ? (
                      <span className="text-xs font-medium text-destructive bg-destructive/10 px-2 py-1 rounded-full">
                        {format(new Date(log.exit_time), 'hh:mm a')}
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-green-600">Active</span>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AttendanceHistory;
