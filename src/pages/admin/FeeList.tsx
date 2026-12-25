import { useEffect, useMemo, useState, useRef } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import AdminLayout from '@/components/AdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ArrowLeft, Loader2, CheckCircle, Clock, AlertCircle, Bell, User, Search, Save, X, Trash2, Receipt, Printer, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';

type StatusFilter = 'all' | 'paid' | 'pending' | 'overdue';

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const FeeList = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: library } = useLibrary();

  const now = new Date();
  const years = useMemo(() => {
    const y = now.getFullYear();
    return [y, y - 1, y - 2, y - 3, y - 4];
  }, []);

  const [year, setYear] = useState<number>(now.getFullYear());
  const [monthIdx, setMonthIdx] = useState<number>(now.getMonth()); // 0..11; -1 = All
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ amount: '', status: 'pending', description: '' });
  const [saving, setSaving] = useState(false);
  const [receipt, setReceipt] = useState<any | null>(null);
  const receiptRef = useRef<HTMLDivElement>(null);
  const [payDialog, setPayDialog] = useState<{ memberId: string; status: 'paid' | 'pending'; memberName: string } | null>(null);
  const [payForm, setPayForm] = useState({ amount: '', note: '', date: new Date().toISOString().slice(0, 10) });
  const [savingPay, setSavingPay] = useState(false);

  const monthLabel = monthIdx < 0 ? `${year} (All months)` : `${MONTH_NAMES[monthIdx]} ${year}`;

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
    queryKey: ['fee-records', library?.id, year, monthIdx],
    queryFn: async () => {
      if (!library) return [];
      const start = monthIdx < 0 ? new Date(year, 0, 1) : new Date(year, monthIdx, 1);
      const end = monthIdx < 0 ? new Date(year + 1, 0, 1) : new Date(year, monthIdx + 1, 1);
      const { data } = await supabase.from('billing_records')
        .select('*')
        .eq('library_id', library.id)
        .gte('created_at', start.toISOString())
        .lt('created_at', end.toISOString())
        .order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!library,
  });

  useEffect(() => {
    if (!library) return;
    const channel = supabase.channel('fee-list-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'billing_records', filter: `library_id=eq.${library.id}` }, () => {
        queryClient.invalidateQueries({ queryKey: ['fee-records'] });
        queryClient.invalidateQueries({ queryKey: ['billing'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [library, queryClient]);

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
      // Months covered (for the year-view summary chips)
      const paidMonths = Array.from(new Set(recs.filter(r => r.status === 'paid').map(r => new Date(r.created_at).getMonth()))).sort();
      const pendingMonths = Array.from(new Set(recs.filter(r => r.status !== 'paid').map(r => new Date(r.created_at).getMonth()))).sort();
      return { ...m, recs, paid, pending, overdue, status, paidMonths, pendingMonths };
    })
    .filter(r => statusFilter === 'all' || r.status === statusFilter)
    .filter(r => !search || r.name.toLowerCase().includes(search.toLowerCase()) || r.unique_code?.toLowerCase().includes(search.toLowerCase()));
  }, [members, records, search, statusFilter]);

  const selected = memberRows.find(r => r.id === selectedId);

  const startEdit = (record: any) => {
    setEditForm({ amount: String(record.amount), status: record.status, description: record.description || '' });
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
    return undefined;
  };

  const deleteRecord = async (id: string) => {
    if (!confirm('Delete this payment record?')) return;
    const { error } = await supabase.from('billing_records').delete().eq('id', id);
    if (error) return toast.error(error.message);
    toast.success('Deleted');
    queryClient.invalidateQueries({ queryKey: ['fee-records'] });
    return undefined;
  };

  const openPayDialog = (memberId: string, status: 'paid' | 'pending', memberName: string) => {
    setPayForm({ amount: '', note: '', date: new Date().toISOString().slice(0, 10) });
    setPayDialog({ memberId, status, memberName });
  };

  const submitPayment = async () => {
    if (!library || !payDialog) return;
    const amount = parseFloat(payForm.amount);
    if (!amount || amount <= 0) { toast.error('Enter a valid amount'); return; }
    setSavingPay(true);
    const created = new Date(payForm.date);
    created.setHours(new Date().getHours(), new Date().getMinutes());
    const { error } = await supabase.from('billing_records').insert({
      library_id: library.id, member_id: payDialog.memberId,
      amount, status: payDialog.status, billing_type: 'subscription',
      description: payForm.note || `${monthLabel} fee`,
      created_at: created.toISOString(),
    } as any);
    setSavingPay(false);
    if (error) return toast.error(error.message);
    toast.success(payDialog.status === 'paid' ? '✓ Payment recorded' : 'Dues added');
    setPayDialog(null);
    queryClient.invalidateQueries({ queryKey: ['fee-records'] });
    return undefined;
  };

  const sendReminder = async (member: any) => {
    const { data: m } = await supabase.from('student_memberships').select('student_user_id').eq('library_id', library!.id).eq('unique_code', member.unique_code).maybeSingle();
    if (!m?.student_user_id) return toast.error('Student not linked to app');
    await supabase.from('notifications').insert({
      user_id: m.student_user_id, title: 'Fee Reminder',
      message: `Please clear pending dues of ₹${member.pending} for ${monthLabel}.`,
      type: 'billing',
    });
    toast.success('Reminder sent');
    return undefined;
  };

  const totals = memberRows.reduce((acc, r) => ({
    paid: acc.paid + r.paid, pending: acc.pending + r.pending, overdue: acc.overdue + r.overdue,
  }), { paid: 0, pending: 0, overdue: 0 });

  const counts = memberRows.reduce((acc, r) => ({
    paid: acc.paid + (r.status === 'paid' ? 1 : 0),
    pending: acc.pending + (r.status === 'pending' ? 1 : 0),
    overdue: acc.overdue + (r.status === 'overdue' ? 1 : 0),
  }), { paid: 0, pending: 0, overdue: 0 });

  const printReceipt = () => {
    const node = receiptRef.current;
    if (!node) return;
    const w = window.open('', '_blank', 'width=400,height=600');
    if (!w) return;
    w.document.write(`<html><head><title>Receipt</title><style>body{font-family:system-ui,sans-serif;margin:0;padding:20px;background:#fff;color:#000}</style></head><body>${node.innerHTML}</body></html>`);
    w.document.close();
    setTimeout(() => { w.print(); w.close(); }, 250);
  };

  const shareReceipt = async () => {
    if (!receipt) return;
    const url = `https://navadhyay.lovable.app/r/${receipt.id}`;
    const text = `Payment Receipt — ${library?.name}\nAmount: ₹${receipt.amount}\nStatus: ${receipt.status}\nVerify: ${url}`;
    if ((navigator as any).share) {
      try { await (navigator as any).share({ title: 'Payment Receipt', text }); } catch {}
    } else {
      navigator.clipboard.writeText(text);
      toast.success('Receipt details copied');
    }
  };

  const monthChip = (idx: number, kind: 'paid' | 'pending') => (
    <span key={`${kind}-${idx}`} className={`text-[10px] px-1.5 py-0.5 rounded-md ${kind === 'paid' ? 'bg-green-500/10 text-green-700 dark:text-green-400' : 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400'}`}>
      {MONTH_NAMES[idx]}
    </span>
  );

  return (
    <AdminLayout title="Fee List">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/billing')}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground flex-1">Fee List</h1>
        </div>

        {/* Year + Month toolbar */}
        <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-xs pb-3 -mx-4 px-4 mb-3 border-b border-border">
          <div className="flex gap-2 mb-2">
            <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
              <SelectTrigger className="h-10 w-24"><SelectValue /></SelectTrigger>
              <SelectContent>
                {years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={String(monthIdx)} onValueChange={(v) => setMonthIdx(Number(v))}>
              <SelectTrigger className="h-10 flex-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="-1">All months ({year})</SelectItem>
                {MONTH_NAMES.map((m, i) => <SelectItem key={m} value={String(i)}>{m} {year}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search by name or code..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10 h-9" />
          </div>
        </div>

        {/* Big status cards (tap to filter) */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          {([
            { key: 'paid' as const, label: 'Paid', amt: totals.paid, count: counts.paid, color: 'text-green-600', bg: 'bg-green-500/10', icon: CheckCircle },
            { key: 'pending' as const, label: 'Pending', amt: totals.pending, count: counts.pending, color: 'text-yellow-600', bg: 'bg-yellow-500/10', icon: Clock },
            { key: 'overdue' as const, label: 'Dues', amt: totals.overdue, count: counts.overdue, color: 'text-destructive', bg: 'bg-destructive/10', icon: AlertCircle },
          ]).map(({ key, label, amt, count, color, bg, icon: Icon }) => (
            <button key={key} onClick={() => setStatusFilter(statusFilter === key ? 'all' : key)}
              className={`text-left rounded-2xl p-3 border-2 transition-all ${statusFilter === key ? 'border-accent shadow-md' : 'border-transparent shadow-xs bg-card'}`}>
              <div className={`w-8 h-8 rounded-lg ${bg} flex items-center justify-center mb-1.5`}>
                <Icon className={`w-4 h-4 ${color}`} />
              </div>
              <p className={`text-base font-bold ${color}`}>₹{amt}</p>
              <p className="text-[10px] text-muted-foreground">{label} · {count} {count === 1 ? 'student' : 'students'}</p>
            </button>
          ))}
        </div>

        {statusFilter !== 'all' && (
          <div className="flex justify-between items-center mb-2">
            <p className="text-xs text-muted-foreground">Showing <span className="font-semibold text-foreground">{statusFilter}</span> only · <span className="text-foreground">{monthLabel}</span></p>
            <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setStatusFilter('all')}>Clear filter</Button>
          </div>
        )}

        {/* Member rows with colored left strip */}
        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>
        ) : memberRows.length === 0 ? (
          <div className="text-center py-12"><p className="text-muted-foreground">No students match this filter</p></div>
        ) : (
          <div className="space-y-2 mb-4">
            {memberRows.map((r, i) => {
              const isOpen = selectedId === r.id;
              const stripColor = r.status === 'paid' ? 'bg-green-500' : r.status === 'pending' ? 'bg-yellow-500' : r.status === 'overdue' ? 'bg-destructive' : 'bg-muted';
              return (
                <motion.div key={r.id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.02 }}>
                  <Card className={`border ${isOpen ? 'border-accent shadow-md' : 'border-transparent shadow-xs'} cursor-pointer transition-all overflow-hidden`}
                    onClick={() => { setSelectedId(isOpen ? null : r.id); setEditing(false); }}>
                    <CardContent className="p-0 flex items-stretch">
                      <div className={`w-1 ${stripColor}`} />
                      <div className="flex-1 p-3 flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center shrink-0"><User className="w-5 h-5 text-accent" /></div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">{r.name}</p>
                          <p className="text-[10px] text-muted-foreground font-mono truncate">{r.unique_code}{r.shift_name ? ` · ${r.shift_name}` : ''}</p>
                        </div>
                        <div className="text-right shrink-0">
                          {r.paid > 0 && <p className="text-sm font-bold text-green-600 leading-tight">₹{r.paid} <span className="text-[9px] font-normal">paid</span></p>}
                          {r.pending > 0 && <p className="text-sm font-bold text-yellow-600 leading-tight">₹{r.pending} <span className="text-[9px] font-normal">pending</span></p>}
                          {r.overdue > 0 && <p className="text-sm font-bold text-destructive leading-tight">₹{r.overdue} <span className="text-[9px] font-normal">dues</span></p>}
                          {r.status === 'none' && <p className="text-[10px] text-muted-foreground">No record</p>}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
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
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setSelectedId(null)}><X className="w-4 h-4" /></Button>
                </div>

                {/* Year-view: monthly clear/unclear chips */}
                {monthIdx < 0 && (selected.paidMonths.length > 0 || selected.pendingMonths.length > 0) && (
                  <div className="mb-3 space-y-1.5">
                    {selected.paidMonths.length > 0 && (
                      <div className="flex flex-wrap gap-1 items-center">
                        <span className="text-[10px] font-semibold text-green-700 dark:text-green-400 uppercase tracking-wider mr-1">Paid:</span>
                        {selected.paidMonths.map((m: number) => monthChip(m, 'paid'))}
                      </div>
                    )}
                    {selected.pendingMonths.length > 0 && (
                      <div className="flex flex-wrap gap-1 items-center">
                        <span className="text-[10px] font-semibold text-yellow-700 dark:text-yellow-400 uppercase tracking-wider mr-1">Pending:</span>
                        {selected.pendingMonths.map((m: number) => monthChip(m, 'pending'))}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex gap-2 mb-4 flex-wrap">
                  <Button size="sm" variant="outline" className="flex-1 min-w-[110px] border-green-500/40 text-green-700 hover:bg-green-500/10" onClick={() => openPayDialog(selected.id, 'paid', selected.name)}><CheckCircle className="w-4 h-4 mr-1" /> + Paid</Button>
                  <Button size="sm" variant="outline" className="flex-1 min-w-[110px] border-yellow-500/40 text-yellow-700 hover:bg-yellow-500/10" onClick={() => openPayDialog(selected.id, 'pending', selected.name)}><Clock className="w-4 h-4 mr-1" /> + Dues</Button>
                  {selected.pending > 0 && (
                    <Button size="sm" variant="outline" onClick={() => sendReminder(selected)}><Bell className="w-4 h-4" /></Button>
                  )}
                </div>

                <h3 className="text-xs font-semibold text-muted-foreground mb-2">RECORDS · {monthLabel}</h3>
                {selected.recs.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-4">No records for this period</p>
                ) : (
                  <div className="space-y-2">
                    {selected.recs.map((rec: any) => {
                      const isPaid = rec.status === 'paid';
                      const isPending = rec.status === 'pending';
                      return (
                        <div key={rec.id} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-muted/50">
                          <div className="min-w-0 flex-1">
                            <p className={`text-sm font-bold ${isPaid ? 'text-green-600' : isPending ? 'text-yellow-600' : 'text-destructive'}`}>₹{rec.amount}</p>
                            <p className="text-[10px] text-muted-foreground truncate">{rec.description || rec.billing_type}</p>
                            <p className={`text-[10px] ${isPaid ? 'text-green-600' : 'text-destructive'}`}>
                              {new Date(rec.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                            </p>
                          </div>
                          {isPaid && (
                            <Button size="sm" variant="ghost" className="h-7 text-xs gap-1 text-accent" onClick={() => setReceipt({ ...rec, member: selected })}>
                              <Receipt className="w-3.5 h-3.5" /> Receipt
                            </Button>
                          )}
                          <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => startEdit(rec)}>Edit</Button>
                          <Button size="sm" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => deleteRecord(rec.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                        </div>
                      );
                    })}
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

        {/* Receipt Dialog */}
        <Dialog open={!!receipt} onOpenChange={(o) => !o && setReceipt(null)}>
          <DialogContent className="max-w-sm">
            <DialogHeader><DialogTitle>Payment Receipt</DialogTitle></DialogHeader>
            {receipt && (
              <>
                <div ref={receiptRef} className="rounded-2xl border-2 border-dashed border-border p-5 bg-card text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    {(library as any)?.logo_url && <img src={(library as any).logo_url} alt="" className="w-10 h-10 rounded-lg object-cover" />}
                    <h3 className="text-lg font-bold text-foreground">{library?.name || 'Library'}</h3>
                  </div>
                  {(library as any)?.address && <p className="text-[10px] text-muted-foreground mb-3">{(library as any).address}</p>}
                  <div className="border-t border-dashed border-border my-3"></div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Receipt</p>
                  <p className="text-[10px] font-mono text-muted-foreground">#{String(receipt.id).slice(0, 8).toUpperCase()}</p>

                  <div className="text-left text-sm space-y-1.5 mt-4 mb-4">
                    <div className="flex justify-between"><span className="text-muted-foreground">Member</span><span className="font-medium text-foreground">{receipt.member?.name}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Code</span><span className="font-mono text-xs text-foreground">{receipt.member?.unique_code}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">For</span><span className="text-foreground">{receipt.description || monthLabel}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Date</span><span className="text-foreground">{new Date(receipt.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span></div>
                    <div className="flex justify-between pt-2 border-t border-border"><span className="font-semibold">Amount Paid</span><span className="font-bold text-green-600 text-lg">₹{receipt.amount}</span></div>
                  </div>

                  <div className="flex justify-center my-3">
                    <div className="p-2 bg-white rounded-lg">
                      <QRCodeSVG value={`https://navadhyay.lovable.app/r/${receipt.id}`} size={120} level="M" />
                    </div>
                  </div>
                  <p className="text-[9px] text-muted-foreground">Scan to verify · navadhyay.lovable.app</p>
                </div>
                <div className="flex gap-2 mt-2">
                  <Button variant="outline" className="flex-1 gap-2" onClick={printReceipt}><Printer className="w-4 h-4" /> Print</Button>
                  <Button className="flex-1 gap-2" onClick={shareReceipt}><Share2 className="w-4 h-4" /> Share</Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Payment / Dues Dialog */}
        <Dialog open={!!payDialog} onOpenChange={(o) => !o && setPayDialog(null)}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {payDialog?.status === 'paid' ? (
                  <><CheckCircle className="w-5 h-5 text-green-600" /> Record Payment</>
                ) : (
                  <><Clock className="w-5 h-5 text-yellow-600" /> Add Dues</>
                )}
              </DialogTitle>
            </DialogHeader>
            {payDialog && (
              <div className="space-y-4 mt-1">
                <div className="rounded-xl bg-muted/40 px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Student</p>
                  <p className="text-sm font-semibold text-foreground">{payDialog.memberName}</p>
                  <p className="text-[11px] text-muted-foreground">{monthLabel}</p>
                </div>
                <div>
                  <Label className="text-xs">Amount (₹) *</Label>
                  <div className="relative mt-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₹</span>
                    <Input
                      type="number" inputMode="decimal" autoFocus
                      value={payForm.amount}
                      onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                      placeholder="e.g. 500"
                      className="pl-7 h-11 text-base font-semibold"
                      onKeyDown={(e) => { if (e.key === 'Enter' && payForm.amount) submitPayment(); }}
                    />
                  </div>
                  <div className="flex gap-1.5 mt-2 flex-wrap">
                    {[100, 200, 500, 1000, 1500].map(v => (
                      <button key={v} type="button" onClick={() => setPayForm({ ...payForm, amount: String(v) })}
                        className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-muted text-muted-foreground hover:bg-accent/15 hover:text-accent transition">
                        ₹{v}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label className="text-xs">Date</Label>
                  <Input type="date" value={payForm.date} onChange={(e) => setPayForm({ ...payForm, date: e.target.value })} className="mt-1 h-10" />
                </div>
                <div>
                  <Label className="text-xs">Note (optional)</Label>
                  <Input value={payForm.note} onChange={(e) => setPayForm({ ...payForm, note: e.target.value })} placeholder={`${monthLabel} fee`} className="mt-1 h-10" />
                </div>
                <div className="flex gap-2 pt-1">
                  <Button variant="outline" className="flex-1" onClick={() => setPayDialog(null)} disabled={savingPay}>Cancel</Button>
                  <Button
                    className={`flex-1 ${payDialog.status === 'paid' ? 'bg-green-600 hover:bg-green-600/90 text-white' : 'bg-yellow-600 hover:bg-yellow-600/90 text-white'}`}
                    onClick={submitPayment}
                    disabled={savingPay || !payForm.amount}
                  >
                    {savingPay ? <Loader2 className="w-4 h-4 animate-spin" /> : payDialog.status === 'paid' ? 'Save Payment' : 'Save Dues'}
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default FeeList;
