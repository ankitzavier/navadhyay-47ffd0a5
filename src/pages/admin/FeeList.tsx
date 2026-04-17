import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import AdminLayout from '@/components/AdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Loader2, CheckCircle, Clock, AlertCircle, Bell, User, Search, Save, X } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

const FeeList = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: library } = useLibrary();

  const months = useMemo(() => {
    const arr: { value: string; label: string }[] = [];
    const now = new Date();
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      arr.push({
        value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        label: d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
      });
    }
    return arr;
  }, []);

  const [month, setMonth] = useState(months[0].value);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ amount: '', status: 'pending', description: '' });
  const [saving, setSaving] = useState(false);

  const { data: members } = useQuery({
    queryKey: ['fee-members', library?.id],
    queryFn: async () => {
      if (!library) return [];
      const { data } = await supabase.from('members').select('id, name, phone, unique_code, shift_name').eq('library_id', library.id).order('name');
      return data || [];
    },
    enabled: !!library,
  });

  const { data: records, isLoading } = useQuery({
    queryKey: ['fee-records', library?.id, month],
    queryFn: async () => {
      if (!library) return [];
      const [year, m] = month.split('-').map(Number);
      const start = new Date(year, m - 1, 1).toISOString();
      const end = new Date(year, m, 1).toISOString();
      const { data } = await supabase.from('billing_records')
        .select('*')
        .eq('library_id', library.id)
        .gte('created_at', start)
        .lt('created_at', end)
        .order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!library,
  });

  // Realtime
  useEffect(() => {
    if (!library) return;
    const channel = supabase.channel('fee-list-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'billing_records', filter: `library_id=eq.${library.id}` }, () => {
        queryClient.invalidateQueries({ queryKey: ['fee-records'] });
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [library, queryClient]);

  // Build per-member summary for the selected month
  const memberRows = useMemo(() => {
    if (!members) return [];
    const byMember = new Map<string, any[]>();
    (records || []).forEach(r => {
      const list = byMember.get(r.member_id) || [];
      list.push(r);
      byMember.set(r.member_id, list);
    });
    return members.map(m => {
      const recs = byMember.get(m.id) || [];
      const paid = recs.filter(r => r.status === 'paid').reduce((s, r) => s + Number(r.amount), 0);
      const pending = recs.filter(r => r.status === 'pending').reduce((s, r) => s + Number(r.amount), 0);
      const overdue = recs.filter(r => r.status === 'overdue').reduce((s, r) => s + Number(r.amount), 0);
      const status: 'paid' | 'pending' | 'overdue' | 'none' =
        overdue > 0 ? 'overdue' : pending > 0 ? 'pending' : paid > 0 ? 'paid' : 'none';
      return { ...m, recs, paid, pending, overdue, status };
    }).filter(r => !search || r.name.toLowerCase().includes(search.toLowerCase()) || r.unique_code?.toLowerCase().includes(search.toLowerCase()));
  }, [members, records, search]);

  const selected = memberRows.find(r => r.id === selectedId);

  const startEdit = (record: any) => {
    setEditForm({
      amount: String(record.amount),
      status: record.status,
      description: record.description || '',
    });
    setEditing(true);
    (window as any).__editRecordId = record.id;
  };

  const saveEdit = async () => {
    const id = (window as any).__editRecordId;
    if (!id) return;
    setSaving(true);
    const { error } = await supabase.from('billing_records').update({
      amount: parseFloat(editForm.amount) || 0,
      status: editForm.status,
      description: editForm.description || null,
    }).eq('id', id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success('Updated');
    setEditing(false);
    queryClient.invalidateQueries({ queryKey: ['fee-records'] });
  };

  const addPayment = async (memberId: string, status: 'paid' | 'pending') => {
    if (!library) return;
    const amt = prompt(`Enter amount for ${status}:`);
    if (!amt) return;
    const { error } = await supabase.from('billing_records').insert({
      library_id: library.id,
      member_id: memberId,
      amount: parseFloat(amt) || 0,
      status,
      billing_type: 'subscription',
      description: `${months.find(m => m.value === month)?.label} fee`,
    });
    if (error) return toast.error(error.message);
    toast.success('Payment recorded');
    queryClient.invalidateQueries({ queryKey: ['fee-records'] });
  };

  const sendReminder = async (member: any) => {
    // Get the student's user_id via membership
    const { data: m } = await supabase.from('student_memberships').select('student_user_id').eq('library_id', library!.id).eq('unique_code', member.unique_code).maybeSingle();
    if (!m?.student_user_id) return toast.error('Student not linked to app');
    await supabase.from('notifications').insert({
      user_id: m.student_user_id,
      title: 'Fee Reminder',
      message: `Please clear pending dues of ₹${member.pending} for ${months.find(x => x.value === month)?.label}.`,
      type: 'billing',
    });
    toast.success('Reminder sent');
  };

  const totals = memberRows.reduce((acc, r) => ({
    paid: acc.paid + r.paid, pending: acc.pending + r.pending, overdue: acc.overdue + r.overdue,
  }), { paid: 0, pending: 0, overdue: 0 });

  return (
    <AdminLayout title="Fee List">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/billing')}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground flex-1">Fee List</h1>
        </div>

        {/* Month selector + search */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger className="sm:w-56"><SelectValue /></SelectTrigger>
            <SelectContent>
              {months.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search by name or code..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
          </div>
        </div>

        {/* Totals */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <Card className="border-0 shadow-sm"><CardContent className="p-3 text-center"><p className="text-xs text-muted-foreground">Paid</p><p className="text-base font-bold text-green-600">₹{totals.paid}</p></CardContent></Card>
          <Card className="border-0 shadow-sm"><CardContent className="p-3 text-center"><p className="text-xs text-muted-foreground">Pending</p><p className="text-base font-bold text-warning">₹{totals.pending}</p></CardContent></Card>
          <Card className="border-0 shadow-sm"><CardContent className="p-3 text-center"><p className="text-xs text-muted-foreground">Overdue</p><p className="text-base font-bold text-destructive">₹{totals.overdue}</p></CardContent></Card>
        </div>

        {/* Horizontal scrollable list */}
        <p className="text-xs text-muted-foreground mb-2">Tap a student to view summary</p>
        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>
        ) : memberRows.length === 0 ? (
          <div className="text-center py-12"><p className="text-muted-foreground">No students yet</p></div>
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-3 mb-4 -mx-4 px-4 snap-x">
            {memberRows.map((r, i) => (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.02 }}
                onClick={() => { setSelectedId(r.id === selectedId ? null : r.id); setEditing(false); }}
                className={`shrink-0 w-44 snap-start cursor-pointer rounded-xl border-2 p-3 transition-all ${selectedId === r.id ? 'border-accent bg-accent/5 shadow-md' : 'border-border bg-card hover:border-accent/50'}`}
              >
                <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center mb-2"><User className="w-5 h-5 text-accent" /></div>
                <p className="text-sm font-semibold text-foreground truncate">{r.name}</p>
                <p className="text-[10px] text-muted-foreground font-mono truncate">{r.unique_code}</p>
                <Badge
                  variant={r.status === 'paid' ? 'default' : r.status === 'pending' ? 'secondary' : r.status === 'overdue' ? 'destructive' : 'outline'}
                  className="mt-2 text-[10px]"
                >
                  {r.status === 'paid' && <CheckCircle className="w-3 h-3 mr-1" />}
                  {r.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                  {r.status === 'overdue' && <AlertCircle className="w-3 h-3 mr-1" />}
                  {r.status === 'none' ? 'No record' : r.status}
                </Badge>
              </motion.div>
            ))}
          </div>
        )}

        {/* Inline summary */}
        {selected && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="border-2 border-accent/30 shadow-lg">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div>
                    <h2 className="text-base font-bold text-foreground">{selected.name}</h2>
                    <p className="text-xs text-muted-foreground font-mono">{selected.unique_code} · {selected.phone}</p>
                    {selected.shift_name && <Badge variant="outline" className="mt-1 text-[10px]">Shift: {selected.shift_name}</Badge>}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setSelectedId(null)}><X className="w-4 h-4" /></Button>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-4">
                  <div className="text-center p-2 rounded-lg bg-green-500/10"><p className="text-[10px] text-muted-foreground">Paid</p><p className="text-base font-bold text-green-600">₹{selected.paid}</p></div>
                  <div className="text-center p-2 rounded-lg bg-warning/10"><p className="text-[10px] text-muted-foreground">Pending</p><p className="text-base font-bold text-warning">₹{selected.pending}</p></div>
                  <div className="text-center p-2 rounded-lg bg-destructive/10"><p className="text-[10px] text-muted-foreground">Overdue</p><p className="text-base font-bold text-destructive">₹{selected.overdue}</p></div>
                </div>

                <div className="flex gap-2 mb-4">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => addPayment(selected.id, 'paid')}><CheckCircle className="w-4 h-4 mr-1" /> + Paid</Button>
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => addPayment(selected.id, 'pending')}><Clock className="w-4 h-4 mr-1" /> + Dues</Button>
                  {selected.pending > 0 && (
                    <Button size="sm" variant="outline" onClick={() => sendReminder(selected)}><Bell className="w-4 h-4" /></Button>
                  )}
                </div>

                <h3 className="text-xs font-semibold text-muted-foreground mb-2">RECORDS THIS MONTH</h3>
                {selected.recs.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-4">No records for this month</p>
                ) : (
                  <div className="space-y-2">
                    {selected.recs.map((rec: any) => (
                      <div key={rec.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-foreground">₹{rec.amount}</p>
                          <p className="text-[10px] text-muted-foreground truncate">{rec.description || rec.billing_type}</p>
                          <p className="text-[10px] text-muted-foreground">{new Date(rec.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</p>
                        </div>
                        <Badge variant={rec.status === 'paid' ? 'default' : rec.status === 'pending' ? 'secondary' : 'destructive'} className="text-[10px] mr-2">{rec.status}</Badge>
                        <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => startEdit(rec)}>Edit</Button>
                      </div>
                    ))}
                  </div>
                )}

                {editing && (
                  <div className="mt-4 p-3 rounded-lg border border-accent/30 bg-accent/5 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div><Label className="text-xs">Amount</Label><Input type="number" value={editForm.amount} onChange={e => setEditForm({ ...editForm, amount: e.target.value })} className="h-9 mt-0.5" /></div>
                      <div>
                        <Label className="text-xs">Status</Label>
                        <Select value={editForm.status} onValueChange={v => setEditForm({ ...editForm, status: v })}>
                          <SelectTrigger className="h-9 mt-0.5"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="paid">Paid</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="overdue">Overdue</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div><Label className="text-xs">Note</Label><Input value={editForm.description} onChange={e => setEditForm({ ...editForm, description: e.target.value })} className="h-9 mt-0.5" /></div>
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1" onClick={saveEdit} disabled={saving}>{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4 mr-1" />Save</>}</Button>
                      <Button size="sm" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </AdminLayout>
  );
};

export default FeeList;
