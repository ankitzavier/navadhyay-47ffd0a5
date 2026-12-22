import { useState, useMemo } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import AdminLayout from '@/components/AdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ArrowLeft, Plus, Loader2, Receipt, Trash2, IndianRupee, History, CalendarClock, Calendar as CalendarIcon, Filter } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

type TimeFilter = 'all' | 'past' | 'upcoming';

const Expenses = () => {
  const { data: library } = useLibrary();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', amount: '', category: 'general', description: '', expense_date: new Date().toISOString().split('T')[0], is_upcoming: false });
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');

  const today = new Date().toISOString().split('T')[0];

  const { data: expenses, isLoading } = useQuery({
    queryKey: ['expenses', library?.id],
    queryFn: async () => {
      if (!library) return [];
      const { data, error } = await supabase.from('expenses' as any).select('*').eq('library_id', library.id).order('expense_date', { ascending: false });
      if (error) throw error;
      return data as any[];
    },
    enabled: !!library,
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      if (!library) throw new Error('No library');
      const { error } = await supabase.from('expenses' as any).insert({
        library_id: library.id, title: form.title, amount: parseFloat(form.amount) || 0,
        category: form.category, description: form.description || null, expense_date: form.expense_date,
        is_upcoming: form.is_upcoming,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses'] });
      toast.success('Expense added');
      setOpen(false);
      setForm({ title: '', amount: '', category: 'general', description: '', expense_date: new Date().toISOString().split('T')[0], is_upcoming: false });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('expenses' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['expenses'] }); toast.success('Removed'); },
  });

  const toggleUpcoming = useMutation({
    mutationFn: async ({ id, val }: { id: string; val: boolean }) => {
      const { error } = await supabase.from('expenses' as any).update({ is_upcoming: val }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['expenses'] }),
  });

  const categories = useMemo(() => {
    const set = new Set<string>(['general', 'utility', 'rent', 'salary', 'maintenance', 'supplies']);
    (expenses || []).forEach((e) => e.category && set.add(e.category));
    return Array.from(set);
  }, [expenses]);

  const isUpcoming = (e: any) => e.is_upcoming || e.expense_date > today;

  const filtered = useMemo(() => {
    return (expenses || []).filter((e) => {
      if (filterCategory !== 'all' && e.category !== filterCategory) return false;
      if (timeFilter === 'past' && isUpcoming(e)) return false;
      if (timeFilter === 'upcoming' && !isUpcoming(e)) return false;
      return true;
    });
  }, [expenses, filterCategory, timeFilter, today]);

  const pastTotal = (expenses || []).filter(e => !isUpcoming(e)).reduce((s, e) => s + Number(e.amount), 0);
  const upcomingTotal = (expenses || []).filter(e => isUpcoming(e)).reduce((s, e) => s + Number(e.amount), 0);
  const filteredTotal = filtered.reduce((s, e) => s + Number(e.amount), 0);

  return (
    <AdminLayout title="Expenses">
      <div className="max-w-3xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground flex-1">Expenses</h1>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button size="sm" className="gap-1"><Plus className="w-4 h-4" /> Add</Button></DialogTrigger>
            <DialogContent className="max-w-sm">
              <DialogHeader><DialogTitle>Add Expense</DialogTitle></DialogHeader>
              <div className="space-y-3 mt-2">
                <div><Label>Title *</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., Electricity bill" className="mt-1" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Amount (₹) *</Label><Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="mt-1" /></div>
                  <div>
                    <Label>Category</Label>
                    <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div><Label>Date</Label><Input type="date" value={form.expense_date} onChange={(e) => setForm({ ...form, expense_date: e.target.value })} className="mt-1" /></div>
                <div className="flex items-center justify-between rounded-xl border border-border bg-muted/30 p-3">
                  <div className="flex items-center gap-2">
                    <CalendarClock className="w-4 h-4 text-amber-600" />
                    <div>
                      <p className="text-sm font-medium text-foreground">Upcoming expense</p>
                      <p className="text-[10px] text-muted-foreground">Planned/future cost — kept separate from spent total</p>
                    </div>
                  </div>
                  <Switch checked={form.is_upcoming} onCheckedChange={(v) => setForm({ ...form, is_upcoming: v })} />
                </div>
                <div><Label>Description (optional)</Label><Textarea placeholder="Notes about this expense..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 min-h-[70px]" /></div>
                <Button className="w-full" onClick={() => addMutation.mutate()} disabled={!form.title || !form.amount || addMutation.isPending}>
                  {addMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Expense'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Two-up totals */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <Card className="border-0 shadow-xs">
            <CardContent className="p-3 text-center">
              <div className="w-8 h-8 rounded-lg bg-destructive/10 flex items-center justify-center mx-auto mb-1"><IndianRupee className="w-4 h-4 text-destructive" /></div>
              <p className="text-lg font-bold text-foreground">₹{pastTotal}</p>
              <p className="text-[10px] text-muted-foreground">Spent so far</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-xs">
            <CardContent className="p-3 text-center">
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center mx-auto mb-1"><CalendarClock className="w-4 h-4 text-amber-600" /></div>
              <p className="text-lg font-bold text-amber-600">₹{upcomingTotal}</p>
              <p className="text-[10px] text-muted-foreground">Upcoming</p>
            </CardContent>
          </Card>
        </div>

        {/* Time filter chips with icons */}
        <div className="flex gap-2 mb-3 overflow-x-auto pb-1">
          <Button size="sm" variant={timeFilter === 'all' ? 'default' : 'outline'} className="h-8 shrink-0 gap-1" onClick={() => setTimeFilter('all')}>
            <CalendarIcon className="w-3.5 h-3.5" /> All
          </Button>
          <Button size="sm" variant={timeFilter === 'past' ? 'default' : 'outline'} className="h-8 shrink-0 gap-1" onClick={() => setTimeFilter('past')}>
            <History className="w-3.5 h-3.5" /> Past
          </Button>
          <Button size="sm" variant={timeFilter === 'upcoming' ? 'default' : 'outline'} className={`h-8 shrink-0 gap-1 ${timeFilter === 'upcoming' ? '' : 'text-amber-600 border-amber-600/30'}`} onClick={() => setTimeFilter('upcoming')}>
            <CalendarClock className="w-3.5 h-3.5" /> Upcoming
          </Button>
          <div className="ml-auto shrink-0">
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger className="h-8 text-xs w-32"><Filter className="w-3 h-3 mr-1" /><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        {(timeFilter !== 'all' || filterCategory !== 'all') && (
          <p className="text-xs text-muted-foreground mb-2">Filtered total: <span className="font-bold text-foreground">₹{filteredTotal}</span></p>
        )}

        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <Receipt className="w-12 h-12 text-muted-foreground mx-auto mb-2 opacity-40" />
            <p className="text-muted-foreground">No expenses {timeFilter !== 'all' ? `in ${timeFilter}` : 'yet'}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((e) => {
              const upcoming = isUpcoming(e);
              return (
                <Card key={e.id} className="border-0 shadow-xs">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-medium text-foreground text-sm truncate">{e.title}</p>
                          {upcoming && <Badge className="text-[9px] bg-amber-500/15 text-amber-700 border-amber-500/30 hover:bg-amber-500/15">Upcoming</Badge>}
                        </div>
                        <p className="text-[10px] text-muted-foreground">{e.category} · {format(new Date(e.expense_date), 'dd MMM yyyy')}</p>
                      </div>
                      <p className={`text-base font-bold shrink-0 mr-2 ${upcoming ? 'text-amber-600' : 'text-destructive'}`}>₹{e.amount}</p>
                      <Switch checked={!!e.is_upcoming} onCheckedChange={(v) => toggleUpcoming.mutate({ id: e.id, val: v })} className="mr-1 scale-75" title="Toggle upcoming" />
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive shrink-0" onClick={() => { if (confirm('Delete?')) deleteMutation.mutate(e.id); }}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    {e.description && (
                      <p className="text-xs text-muted-foreground mt-1.5 pl-0.5">{e.description}</p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default Expenses;
