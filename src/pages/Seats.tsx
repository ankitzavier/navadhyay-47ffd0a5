import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import AdminLayout from '@/components/AdminLayout';
import EmptyState from '@/components/EmptyState';
import { Armchair, Loader2, Plus, User, ArrowLeft, Download, RefreshCw, Trash2, Settings2, LayoutGrid } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { format } from 'date-fns';

const seatColor = (seat: any) => {
  if (!seat.is_occupied && seat.current_member_id) return 'bg-yellow-500/80 text-yellow-950';
  if (seat.is_occupied) return 'bg-destructive text-destructive-foreground';
  return 'bg-green-500/80 text-green-950';
};

const seatStatus = (seat: any) => {
  if (!seat.is_occupied && seat.current_member_id) return 'reserved';
  if (seat.is_occupied) return 'occupied';
  return 'available';
};

const Seats = () => {
  const { data: library } = useLibrary();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [selectedSeat, setSelectedSeat] = useState<any>(null);
  const [assignDialog, setAssignDialog] = useState(false);
  const [assignForm, setAssignForm] = useState({ name: '' });
  const [refreshing, setRefreshing] = useState(false);
  const [manageMode, setManageMode] = useState(false);
  const [addCount, setAddCount] = useState('');
  const [selectedForDelete, setSelectedForDelete] = useState<Set<string>>(new Set());
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState<'all' | 'available' | 'occupied' | 'reserved'>('all');

  const { data: seats, isLoading } = useQuery({
    queryKey: ['seats', library?.id],
    queryFn: async () => {
      if (!library) return [];
      const { data, error } = await supabase.from('seats').select('*, members(name, phone)').eq('library_id', library.id).order('seat_number');
      if (error) throw error;
      return data;
    },
    enabled: !!library,
  });

  const { data: activeMembers } = useQuery({
    queryKey: ['active-members-seats', library?.id],
    queryFn: async () => {
      if (!library) return [];
      const { data } = await supabase.from('attendance_logs').select('id, entry_time, exit_time, duration_minutes, seat_number, member_id').eq('library_id', library.id).order('entry_time', { ascending: false }).limit(50);
      if (!data) return [];
      const memberIds = [...new Set(data.map(d => d.member_id))];
      const { data: mems } = await supabase.from('members').select('id, name, phone, joined_at').in('id', memberIds);
      const memberMap = new Map((mems || []).map(m => [m.id, m]));
      return data.map(d => ({ ...d, member: memberMap.get(d.member_id) })).filter(d => d.member);
    },
    enabled: !!library,
  });

  useEffect(() => {
    if (!library) return;
    const channel = supabase.channel('seats-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'seats', filter: `library_id=eq.${library.id}` }, () => {
        queryClient.invalidateQueries({ queryKey: ['seats', library.id] });
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [library, queryClient]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && library) {
        setRefreshing(true);
        queryClient.invalidateQueries({ queryKey: ['seats', library.id] }).then(() => {
          setTimeout(() => setRefreshing(false), 800);
        });
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [library, queryClient]);

  const assignMutation = useMutation({
    mutationFn: async ({ seatId, memberId }: { seatId: string; memberId: string }) => {
      const { error } = await supabase.from('seats').update({ is_occupied: true, current_member_id: memberId }).eq('id', seatId);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['seats'] }); setAssignDialog(false); setSelectedSeat(null); toast.success('Seat assigned'); },
  });

  const freeSeatMutation = useMutation({
    mutationFn: async (seatId: string) => {
      const { error } = await supabase.from('seats').update({ is_occupied: false, current_member_id: null }).eq('id', seatId);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['seats'] }); setSelectedSeat(null); toast.success('Seat freed'); },
  });

  const addSeats = async () => {
    const count = parseInt(addCount);
    if (!count || count < 1 || !library) return;
    setAdding(true);
    const maxSeat = seats?.reduce((max, s) => Math.max(max, s.seat_number), 0) ?? 0;
    const newSeats = Array.from({ length: count }, (_, i) => ({
      library_id: library.id,
      seat_number: maxSeat + i + 1,
    }));
    const { error } = await supabase.from('seats').insert(newSeats);
    setAdding(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`${count} seats added!`);
    setAddCount('');
    queryClient.invalidateQueries({ queryKey: ['seats'] });
  };

  const deleteSelected = async () => {
    if (selectedForDelete.size === 0) return;
    const ids = Array.from(selectedForDelete);
    const { error } = await supabase.from('seats').delete().in('id', ids);
    if (error) { toast.error(error.message); return; }
    toast.success(`${ids.length} seat(s) removed`);
    setSelectedForDelete(new Set());
    queryClient.invalidateQueries({ queryKey: ['seats'] });
  };

  const toggleSelectForDelete = (id: string) => {
    setSelectedForDelete(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const available = seats?.filter(s => !s.is_occupied && !s.current_member_id).length ?? 0;
  const occupied = seats?.filter(s => s.is_occupied).length ?? 0;
  const reserved = seats?.filter(s => !s.is_occupied && s.current_member_id).length ?? 0;
  const total = seats?.length ?? 0;

  const exportCSV = () => {
    if (!activeMembers) return;
    const rows = [['Name', 'Phone', 'Entry', 'Exit', 'Seat', 'Join Date']];
    activeMembers.forEach(l => {
      rows.push([l.member?.name || '', l.member?.phone || '', format(new Date(l.entry_time), 'HH:mm'), l.exit_time ? format(new Date(l.exit_time), 'HH:mm') : 'Active', String(l.seat_number ?? ''), l.member?.joined_at ? format(new Date(l.member.joined_at), 'dd/MM/yyyy') : '']);
    });
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'seat_members.csv'; a.click();
  };

  return (
    <AdminLayout title="Seat Management">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0"><ArrowLeft className="w-5 h-5" /></Button>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-foreground">Seat Management</h1>
            <p className="text-sm text-muted-foreground">{total} total · {available} free · {occupied} occupied</p>
          </div>
          <Button variant="outline" size="sm" className="gap-1" onClick={() => setManageMode(!manageMode)}>
            <Settings2 className="w-4 h-4" /> {manageMode ? 'Done' : 'Manage'}
          </Button>
          {refreshing && <RefreshCw className="w-4 h-4 animate-spin text-muted-foreground" />}
        </div>

        {/* Manage Seats Section */}
        {manageMode && (
          <Card className="border-0 shadow-sm mb-4">
            <CardContent className="p-4 space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Manage Seats</h3>
              
              {/* Horizontal scrollable seat list */}
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                {seats?.map(seat => (
                  <button key={seat.id}
                    onClick={() => toggleSelectForDelete(seat.id)}
                    className={`min-w-[48px] h-12 rounded-xl flex flex-col items-center justify-center text-xs font-medium transition-all ${
                      selectedForDelete.has(seat.id) ? 'bg-destructive text-destructive-foreground ring-2 ring-destructive' : seatColor(seat)
                    }`}>
                    <span>{seat.seat_number}</span>
                  </button>
                ))}
              </div>

              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <Label className="text-xs">Add seats</Label>
                  <Input type="number" placeholder="Count (e.g. 5)" value={addCount} onChange={e => setAddCount(e.target.value)} className="mt-1" min="1" />
                </div>
                <Button size="sm" className="gap-1 h-10" onClick={addSeats} disabled={adding || !addCount}>
                  {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /> Add</>}
                </Button>
              </div>

              {selectedForDelete.size > 0 && (
                <Button variant="destructive" size="sm" className="w-full gap-1" onClick={deleteSelected}>
                  <Trash2 className="w-4 h-4" /> Delete {selectedForDelete.size} seat(s)
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* Filter Tabs — All / Available / Occupied / Reserved */}
        <Card className="border-0 shadow-sm mb-4">
          <CardContent className="p-2">
            <div className="grid grid-cols-4 gap-1">
              {([
                { key: 'all', label: 'All', count: total, dot: 'bg-foreground' },
                { key: 'available', label: 'Available', count: available, dot: 'bg-green-500' },
                { key: 'occupied', label: 'Occupied', count: occupied, dot: 'bg-destructive' },
                { key: 'reserved', label: 'Reserved', count: reserved, dot: 'bg-yellow-500' },
              ] as const).map(t => (
                <button
                  key={t.key}
                  onClick={() => setFilter(t.key)}
                  className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl text-xs font-medium transition-all ${
                    filter === t.key ? 'bg-accent/15 text-accent ring-1 ring-accent/30' : 'text-muted-foreground hover:bg-muted/60'
                  }`}>
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${t.dot}`} />
                    <span>{t.label}</span>
                  </div>
                  <span className="text-[10px] font-mono opacity-80">{t.count}</span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>
        ) : !seats || seats.length === 0 ? (
          <EmptyState icon={Armchair} title="No seats configured" description="Use 'Manage' to add seats" />
        ) : (
          <div className="grid grid-cols-5 md:grid-cols-8 lg:grid-cols-10 gap-2">
            {seats
              .filter(s => {
                if (filter === 'all') return true;
                if (filter === 'available') return !s.is_occupied && !s.current_member_id;
                if (filter === 'occupied') return s.is_occupied;
                if (filter === 'reserved') return !s.is_occupied && s.current_member_id;
                return true;
              })
              .map((seat, i) => (
              <Tooltip key={seat.id}>
                <TooltipTrigger asChild>
                  <motion.button initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.01 }}
                    onClick={() => !manageMode && setSelectedSeat(seat)}
                    className={`aspect-square rounded-xl flex items-center justify-center text-xl md:text-2xl font-extrabold transition-all hover:scale-105 cursor-pointer shadow-sm ${seatColor(seat)}`}>
                    {seat.seat_number}
                  </motion.button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Seat #{seat.seat_number} — {seat.is_occupied && seat.members ? `${(seat.members as any).name}` : seatStatus(seat)}</p>
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        )}

        {/* Member Activity */}
        {activeMembers && activeMembers.length > 0 && (
          <div className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Recent Activity</h2>
              <Button variant="outline" size="sm" className="gap-1" onClick={exportCSV}><Download className="w-3 h-3" /> Export</Button>
            </div>
            <div className="space-y-2">
              {activeMembers.slice(0, 20).map((log: any) => (
                <div key={log.id} className="p-3 rounded-xl bg-card border border-border flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center text-xs font-bold text-accent">
                      {(log.member?.name || 'U')[0]}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{log.member?.name}</p>
                      <p className="text-[10px] text-muted-foreground">{log.member?.phone}</p>
                    </div>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">
                    <p>In: {format(new Date(log.entry_time), 'HH:mm')}</p>
                    <p>Out: {log.exit_time ? format(new Date(log.exit_time), 'HH:mm') : <span className="text-green-500">Active</span>}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Seat Detail Dialog */}
        <Dialog open={!!selectedSeat} onOpenChange={() => setSelectedSeat(null)}>
          <DialogContent className="max-w-xs">
            <DialogHeader><DialogTitle>Seat #{selectedSeat?.seat_number}</DialogTitle></DialogHeader>
            {selectedSeat?.is_occupied ? (
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-accent/5">
                  <div className="flex items-center gap-3">
                    <User className="w-5 h-5 text-accent" />
                    <div>
                      <p className="font-medium text-foreground">{(selectedSeat.members as any)?.name || 'Unknown'}</p>
                      <p className="text-xs text-muted-foreground">{(selectedSeat.members as any)?.phone || ''}</p>
                    </div>
                  </div>
                </div>
                <Button variant="destructive" className="w-full" onClick={() => freeSeatMutation.mutate(selectedSeat.id)} disabled={freeSeatMutation.isPending}>
                  {freeSeatMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Free This Seat'}
                </Button>
              </div>
            ) : (
              <div className="text-center py-4">
                <p className="text-muted-foreground mb-3">This seat is available</p>
                <Button variant="outline" onClick={() => setAssignDialog(true)}><Plus className="w-4 h-4 mr-1" /> Assign Member</Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={assignDialog} onOpenChange={setAssignDialog}>
          <DialogContent className="max-w-xs">
            <DialogHeader><DialogTitle>Assign to Seat #{selectedSeat?.seat_number}</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Member Code</Label><Input value={assignForm.name} onChange={(e) => setAssignForm({ name: e.target.value })} placeholder="Enter unique code" className="mt-1" /></div>
              <Button className="w-full" disabled={!assignForm.name || assignMutation.isPending} onClick={async () => {
                if (!library) return;
                const { data: member } = await supabase.from('members').select('id').eq('unique_code', assignForm.name).eq('library_id', library.id).maybeSingle();
                if (!member) { toast.error('Member not found'); return; }
                assignMutation.mutate({ seatId: selectedSeat.id, memberId: member.id });
              }}>
                {assignMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Assign'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default Seats;
