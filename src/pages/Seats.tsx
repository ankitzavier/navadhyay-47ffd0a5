import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AdminLayout from '@/components/AdminLayout';
import { Armchair, Loader2, Plus, User, X } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

const Seats = () => {
  const { data: library } = useLibrary();
  const queryClient = useQueryClient();
  const [selectedSeat, setSelectedSeat] = useState<any>(null);
  const [assignDialog, setAssignDialog] = useState(false);
  const [assignForm, setAssignForm] = useState({ name: '', phone: '' });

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

  // Realtime subscription
  useEffect(() => {
    if (!library) return;
    const channel = supabase
      .channel('seats-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'seats', filter: `library_id=eq.${library.id}` }, () => {
        queryClient.invalidateQueries({ queryKey: ['seats', library.id] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [library, queryClient]);

  const assignMutation = useMutation({
    mutationFn: async ({ seatId, memberId }: { seatId: string; memberId: string }) => {
      const { error } = await supabase.from('seats').update({ is_occupied: true, current_member_id: memberId }).eq('id', seatId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['seats'] });
      setAssignDialog(false);
      setSelectedSeat(null);
      toast.success('Seat assigned');
    },
  });

  const freeSeatMutation = useMutation({
    mutationFn: async (seatId: string) => {
      const { error } = await supabase.from('seats').update({ is_occupied: false, current_member_id: null }).eq('id', seatId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['seats'] });
      setSelectedSeat(null);
      toast.success('Seat freed');
    },
  });

  const occupied = seats?.filter((s) => s.is_occupied).length ?? 0;
  const total = seats?.length ?? 0;

  return (
    <AdminLayout title="Seat Management">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-4 md:hidden">
          <div>
            <h1 className="text-xl font-bold text-foreground">Seat Management</h1>
            <p className="text-sm text-muted-foreground">{occupied} occupied / {total} total seats</p>
          </div>
        </div>
        <p className="hidden md:block text-sm text-muted-foreground mb-4">{occupied} occupied / {total} total seats</p>

        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>
        ) : (
          <div className="grid grid-cols-5 md:grid-cols-8 lg:grid-cols-10 gap-2">
            {seats?.map((seat, i) => (
              <motion.button
                key={seat.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.01 }}
                onClick={() => setSelectedSeat(seat)}
                className={`aspect-square rounded-xl flex flex-col items-center justify-center text-xs font-medium transition-all hover:scale-105 cursor-pointer ${
                  seat.is_occupied ? 'bg-accent text-accent-foreground shadow-md' : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
                title={seat.is_occupied && seat.members ? `${(seat.members as any).name}` : 'Available'}
              >
                <Armchair className="w-4 h-4 mb-0.5" />
                <span>{seat.seat_number}</span>
              </motion.button>
            ))}
          </div>
        )}

        <Card className="border-0 shadow-sm mt-6">
          <CardContent className="p-4">
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-muted" /><span className="text-muted-foreground">Available</span></div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-accent" /><span className="text-muted-foreground">Occupied</span></div>
            </div>
          </CardContent>
        </Card>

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
                <Button variant="outline" onClick={() => { setAssignDialog(true); }}>
                  <Plus className="w-4 h-4 mr-1" /> Assign Member
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Assign Dialog — simplified: search member by code */}
        <Dialog open={assignDialog} onOpenChange={setAssignDialog}>
          <DialogContent className="max-w-xs">
            <DialogHeader><DialogTitle>Assign to Seat #{selectedSeat?.seat_number}</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Member Code</Label><Input value={assignForm.name} onChange={(e) => setAssignForm({ ...assignForm, name: e.target.value })} placeholder="Enter unique code" className="mt-1" /></div>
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
