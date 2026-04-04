import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, ArrowLeft, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths } from 'date-fns';
import AdminLayout from '@/components/AdminLayout';

interface AttendanceLog {
  id: string;
  entry_time: string;
  exit_time: string | null;
  duration_minutes: number | null;
  seat_number: number | null;
  member: { name: string; phone: string } | null;
}

const AttendanceHistory = () => {
  const { data: library } = useLibrary();
  const navigate = useNavigate();
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMember, setSelectedMember] = useState<string>('all');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const calendarRef = useRef<HTMLDivElement>(null);

  // Fetch members list
  useEffect(() => {
    if (!library) return;
    supabase.from('members').select('id, name, phone').eq('library_id', library.id).order('name').then(({ data }) => setMembers(data || []));
  }, [library]);

  // Fetch logs for selected month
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
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0 md:flex hidden"><ArrowLeft className="w-5 h-5" /></Button>
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0 md:hidden"><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground flex-1">Attendance History</h1>
          <Button variant="outline" size="sm" className="gap-1" onClick={exportCSV}><Download className="w-4 h-4" /> Export</Button>
        </div>

        {/* Member Selector */}
        <Select value={selectedMember} onValueChange={setSelectedMember}>
          <SelectTrigger className="h-11 rounded-xl mb-4"><SelectValue placeholder="All Members" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Members</SelectItem>
            {members.map(m => <SelectItem key={m.id} value={m.id}>{m.name} ({m.phone})</SelectItem>)}
          </SelectContent>
        </Select>

        {/* Horizontal Calendar */}
        <Card className="border-0 shadow-sm mb-4">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}><ChevronLeft className="w-4 h-4" /></Button>
              <span className="font-semibold text-foreground">{format(currentMonth, 'MMMM yyyy')}</span>
              <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}><ChevronRight className="w-4 h-4" /></Button>
            </div>
            <div ref={calendarRef} className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-hide">
              {daysInMonth.map(day => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const attended = attendedDates.has(dateStr);
                const isSelected = isSameDay(day, selectedDate);
                const isToday = isSameDay(day, new Date());
                return (
                  <button key={dateStr} onClick={() => setSelectedDate(day)}
                    className={`flex flex-col items-center min-w-[40px] py-2 px-1 rounded-xl text-xs font-medium transition-all ${
                      isSelected ? 'bg-accent text-accent-foreground shadow-sm' :
                      attended ? 'bg-green-500/15 text-green-600' :
                      isToday ? 'bg-muted text-foreground' :
                      'text-muted-foreground hover:bg-muted/50'
                    }`}>
                    <span className="text-[10px] uppercase">{format(day, 'EEE')}</span>
                    <span className="text-sm">{format(day, 'd')}</span>
                    {attended && !isSelected && <div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-0.5" />}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-1"><div className="w-2.5 h-2.5 rounded-full bg-green-500" /> Present</div>
              <div className="flex items-center gap-1"><div className="w-2.5 h-2.5 rounded-full bg-muted-foreground/20" /> No record</div>
            </div>
          </CardContent>
        </Card>

        {/* Day Logs */}
        <div className="mb-2">
          <h3 className="text-sm font-semibold text-muted-foreground mb-2">{format(selectedDate, 'EEEE, MMM d, yyyy')} — {dayLogs.length} record{dayLogs.length !== 1 ? 's' : ''}</h3>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>
        ) : dayLogs.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">No records for this date</div>
        ) : (
          <div className="space-y-2">
            {dayLogs.map((log) => (
              <div key={log.id} className="p-3.5 rounded-xl bg-card border border-border">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-medium text-foreground text-sm">{log.member?.name || 'Unknown'}</span>
                  {log.seat_number && <span className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">Seat {log.seat_number}</span>}
                </div>
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span>In: {format(new Date(log.entry_time), 'hh:mm a')}</span>
                  <span>Out: {log.exit_time ? format(new Date(log.exit_time), 'hh:mm a') : '—'}</span>
                  {log.duration_minutes != null && <span>{Math.floor(log.duration_minutes / 60)}h {log.duration_minutes % 60}m</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AttendanceHistory;
