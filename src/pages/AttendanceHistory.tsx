import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Search, Calendar } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import BottomNav from '@/components/BottomNav';

interface AttendanceLog {
  id: string;
  entry_time: string;
  exit_time: string | null;
  duration_minutes: number | null;
  seat_number: number | null;
  member: { name: string; phone: string } | null;
}

const AttendanceHistory = () => {
  const navigate = useNavigate();
  const { data: library } = useLibrary();
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [dateTo, setDateTo] = useState(() => format(new Date(), 'yyyy-MM-dd'));

  useEffect(() => {
    if (!library) return;
    const fetchLogs = async () => {
      setLoading(true);
      const from = `${dateFrom}T00:00:00`;
      const to = `${dateTo}T23:59:59`;

      const { data } = await supabase
        .from('attendance_logs')
        .select('id, entry_time, exit_time, duration_minutes, seat_number, member_id')
        .eq('library_id', library.id)
        .gte('entry_time', from)
        .lte('entry_time', to)
        .order('entry_time', { ascending: false })
        .limit(100);

      if (!data) { setLogs([]); setLoading(false); return; }

      // Fetch member names
      const memberIds = [...new Set(data.map(d => d.member_id))];
      const { data: members } = await supabase
        .from('members')
        .select('id, name, phone')
        .in('id', memberIds);

      const memberMap = new Map((members || []).map(m => [m.id, m]));

      setLogs(data.map(d => ({
        ...d,
        member: memberMap.get(d.member_id) || null,
      })));
      setLoading(false);
    };
    fetchLogs();
  }, [library, dateFrom, dateTo]);

  const filtered = logs.filter(l =>
    !search || l.member?.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-xl font-bold text-foreground">Attendance History</h1>
        </div>

        {/* Filters */}
        <div className="space-y-3 mb-5">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by member name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-10 rounded-xl"
            />
          </div>
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="pl-10 h-10 rounded-xl text-sm"
              />
            </div>
            <div className="flex-1 relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="pl-10 h-10 rounded-xl text-sm"
              />
            </div>
          </div>
        </div>

        {/* Results */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">No attendance records found</div>
        ) : (
          <div className="space-y-2">
            {filtered.map((log) => (
              <div key={log.id} className="p-3.5 rounded-xl bg-card border border-border">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-medium text-foreground text-sm">
                    {log.member?.name || 'Unknown'}
                  </span>
                  {log.seat_number && (
                    <span className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">
                      Seat {log.seat_number}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span>In: {format(new Date(log.entry_time), 'hh:mm a')}</span>
                  <span>
                    Out: {log.exit_time ? format(new Date(log.exit_time), 'hh:mm a') : '—'}
                  </span>
                  {log.duration_minutes != null && (
                    <span>{Math.floor(log.duration_minutes / 60)}h {log.duration_minutes % 60}m</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default AttendanceHistory;
