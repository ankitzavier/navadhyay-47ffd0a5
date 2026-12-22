import { useState, useEffect } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AdminLayout from '@/components/AdminLayout';
import { CheckCircle, Clock, AlertCircle, Loader2, ArrowLeft, Plus, ListChecks, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

const Billing = () => {
  const { data: library } = useLibrary();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<'all' | 'pending' | 'paid' | 'overdue'>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ member_id: '', paid: '', dues: '', description: 'Subscription payment' });

  const { data: members } = useQuery({
    queryKey: ['members-billing-dropdown', library?.id],
    queryFn: async () => {
      if (!library) return [];
      const { data } = await supabase.from('members').select('id, name, phone').eq('library_id', library.id).order('name');
      return data || [];
    },
    enabled: !!library,
  });

  const { data: records, isLoading } = useQuery({
    queryKey: ['billing', library?.id, filter],
    queryFn: async () => {
      if (!library) return [];
      let query = supabase.from('billing_records').select('*, members(name, phone)').eq('library_id', library.id).order('created_at', { ascending: false });
      if (filter !== 'all') query = query.eq('status', filter);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: !!library,
  });

  // Realtime sync — keep Billing, Fee List and Dashboard stats in sync
  useEffect(() => {
    if (!library) return;
    const channel = supabase.channel('billing-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'billing_records', filter: `library_id=eq.${library.id}` }, () => {
        queryClient.invalidateQueries({ queryKey: ['billing'] });
        queryClient.invalidateQueries({ queryKey: ['fee-records'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [library, queryClient]);

  const markPaid = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from('billing_records').update({ status: 'paid' }).eq('id', id); if (error) throw error; },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['billing'] }); toast.success('Marked as paid'); },
  });

  const addPayment = useMutation({
    mutationFn: async () => {
      if (!library) throw new Error('No library');
      if (!form.member_id) throw new Error('Select a student');
      const paid = parseFloat(form.paid) || 0;
      const dues = parseFloat(form.dues) || 0;
      const inserts: any[] = [];
      if (paid > 0) inserts.push({ library_id: library.id, member_id: form.member_id, amount: paid, status: 'paid', description: form.description, billing_type: 'subscription' });
      if (dues > 0) inserts.push({ library_id: library.id, member_id: form.member_id, amount: dues, status: 'pending', description: `${form.description} (dues)`, billing_type: 'subscription' });
      if (inserts.length === 0) throw new Error('Enter paid or dues amount');
      const { error } = await supabase.from('billing_records').insert(inserts);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['billing'] });
      toast.success('Payment recorded');
      setAddOpen(false);
      setForm({ member_id: '', paid: '', dues: '', description: 'Subscription payment' });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const totalPending = records?.filter((r) => r.status === 'pending').reduce((s, r) => s + Number(r.amount), 0) ?? 0;
  const totalPaid = records?.filter((r) => r.status === 'paid').reduce((s, r) => s + Number(r.amount), 0) ?? 0;
  const totalOverdue = records?.filter((r) => r.status === 'overdue').reduce((s, r) => s + Number(r.amount), 0) ?? 0;

  return (
    <AdminLayout title="Billing">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0"><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground flex-1">Billing</h1>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild><Button size="sm" className="gap-1"><Plus className="w-4 h-4" /> Add Payment</Button></DialogTrigger>
            <DialogContent className="max-w-sm">
              <DialogHeader><DialogTitle>Add Payment</DialogTitle></DialogHeader>
              <div className="space-y-3 mt-2">
                <div>
                  <Label>Student *</Label>
                  <Select value={form.member_id} onValueChange={(v) => setForm({ ...form, member_id: v })}>
                    <SelectTrigger className="mt-1"><SelectValue placeholder="Select student" /></SelectTrigger>
                    <SelectContent>
                      {members?.map((m) => <SelectItem key={m.id} value={m.id}>{m.name} · {m.phone}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-green-600">Paid (₹)</Label>
                    <Input type="number" value={form.paid} onChange={(e) => setForm({ ...form, paid: e.target.value })} className="mt-1" placeholder="0" />
                  </div>
                  <div>
                    <Label className="text-destructive">Dues (₹)</Label>
                    <Input type="number" value={form.dues} onChange={(e) => setForm({ ...form, dues: e.target.value })} className="mt-1" placeholder="0" />
                  </div>
                </div>
                <div><Label>Description</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1" /></div>
                <Button className="w-full" onClick={() => addPayment.mutate()} disabled={addPayment.isPending || !form.member_id}>
                  {addPayment.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Fee List entry card */}
        <Card className="border-0 shadow-xs mb-4 cursor-pointer hover:shadow-md transition bg-accent/5" onClick={() => navigate('/admin/fee-list')}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-accent/10 flex items-center justify-center"><ListChecks className="w-5 h-5 text-accent" /></div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-foreground">View Full Fee List</p>
              <p className="text-xs text-muted-foreground">Month-wise student summary & inline edit</p>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </CardContent>
        </Card>

        <div className="grid grid-cols-3 gap-3 mb-6">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="border-0 shadow-xs"><CardContent className="p-4 text-center">
              <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center mx-auto mb-2"><Clock className="w-5 h-5 text-warning" /></div>
              <p className="text-xl font-bold text-foreground">₹{totalPending}</p><p className="text-xs text-muted-foreground">Dues</p>
            </CardContent></Card>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <Card className="border-0 shadow-xs"><CardContent className="p-4 text-center">
              <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center mx-auto mb-2"><CheckCircle className="w-5 h-5 text-success" /></div>
              <p className="text-xl font-bold text-foreground">₹{totalPaid}</p><p className="text-xs text-muted-foreground">Paid</p>
            </CardContent></Card>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card className="border-0 shadow-xs"><CardContent className="p-4 text-center">
              <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center mx-auto mb-2"><AlertCircle className="w-5 h-5 text-destructive" /></div>
              <p className="text-xl font-bold text-foreground">₹{totalOverdue}</p><p className="text-xs text-muted-foreground">Overdue</p>
            </CardContent></Card>
          </motion.div>
        </div>

        <div className="flex gap-2 mb-4 overflow-x-auto">
          {(['all', 'pending', 'paid', 'overdue'] as const).map((f) => (
            <Button key={f} variant={filter === f ? 'default' : 'outline'} size="sm" onClick={() => setFilter(f)} className="capitalize shrink-0">{f}</Button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>
        ) : records?.length === 0 ? (
          <div className="text-center py-12"><p className="text-muted-foreground">No billing records</p></div>
        ) : (
          <div className="space-y-3">
            {records?.map((record, i) => (
              <motion.div key={record.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                <Card className="border-0 shadow-xs">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-foreground truncate">{(record.members as any)?.name ?? 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{(record.members as any)?.phone || ''}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5 truncate">{record.description || record.billing_type}</p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <Badge variant={record.status === 'paid' ? 'default' : record.status === 'pending' ? 'secondary' : 'destructive'} className="text-[10px]">
                            {record.status === 'paid' && <CheckCircle className="w-3 h-3 mr-1" />}
                            {record.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                            {record.status === 'overdue' && <AlertCircle className="w-3 h-3 mr-1" />}
                            {record.status === 'pending' ? 'Dues' : record.status}
                          </Badge>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className={`text-lg font-bold ${record.status === 'paid' ? 'text-green-600' : 'text-destructive'}`}>₹{record.amount}</p>
                        {record.status === 'pending' && <Button size="sm" variant="outline" className="mt-1 text-xs h-7" onClick={() => markPaid.mutate(record.id)} disabled={markPaid.isPending}>Mark Paid</Button>}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default Billing;
