import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import AdminLayout from '@/components/AdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ArrowLeft, Plus, Loader2, Receipt, Trash2, IndianRupee, Filter } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

const Expenses = () => {
  const { data: library } = useLibrary();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', amount: '', category: 'general', description: '', expense_date: new Date().toISOString().split('T')[0] });
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');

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
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses'] });
      toast.success('Expense added');
      setOpen(false);
      setForm({ title: '', amount: '', category: 'general', description: '', expense_date: new Date().toISOString().split('T')[0] });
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

  const categories = useMemo(() => {
    const set = new Set<string>(['general', 'utility', 'rent', 'salary', 'maintenance', 'supplies']);
    (expenses || []).forEach((e) => e.category && set.add(e.category));
    return Array.from(set);
  }, [expenses]);

  const filtered = useMemo(() => {
    return (expenses || []).filter((e) => {
      if (filterCategory !== 'all' && e.category !== filterCategory) return false;
      if (filterFrom && e.expense_date < filterFrom) return false;
      if (filterTo && e.expense_date > filterTo) return false;
      return true;
    });
  }, [expenses, filterCategory, filterFrom, filterTo]);

  const total = filtered.reduce((s, e) => s + Number(e.amount), 0);

  const clearFilters = () => { setFilterCategory('all'); setFilterFrom(''); setFilterTo(''); };
  const hasFilters = filterCategory !== 'all' || filterFrom || filterTo;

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
                <div><Label>Description (optional)</Label><Textarea placeholder="Notes about this expense..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 min-h-[70px]" /></div>
                <Button className="w-full" onClick={() => addMutation.mutate()} disabled={!form.title || !form.amount || addMutation.isPending}>
                  {addMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Expense'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters */}
        <Card className="border-0 shadow-sm mb-4">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-2">
              <Filter className="w-3.5 h-3.5 text-muted-foreground" />
              <p className="text-xs font-medium text-muted-foreground">Filters</p>
              {hasFilters && <button onClick={clearFilters} className="ml-auto text-[10px] text-accent hover:underline">Clear</button>}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Category" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input type="date" value={filterFrom} onChange={(e) => setFilterFrom(e.target.value)} className="h-9 text-xs" placeholder="From" />
              <Input type="date" value={filterTo} onChange={(e) => setFilterTo(e.target.value)} className="h-9 text-xs" placeholder="To" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm mb-4">
          <CardContent className="p-4 text-center">
            <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center mx-auto mb-2"><IndianRupee className="w-5 h-5 text-destructive" /></div>
            <p className="text-2xl font-bold text-foreground">₹{total}</p>
            <p className="text-xs text-muted-foreground">{hasFilters ? 'Filtered total' : 'Total expenses'}</p>
          </CardContent>
        </Card>

        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <Receipt className="w-12 h-12 text-muted-foreground mx-auto mb-2 opacity-40" />
            <p className="text-muted-foreground">{hasFilters ? 'No expenses match filters' : 'No expenses yet'}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((e) => (
              <Card key={e.id} className="border-0 shadow-sm">
                <CardContent className="p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground text-sm">{e.title}</p>
                      <p className="text-[10px] text-muted-foreground">{e.category} · {format(new Date(e.expense_date), 'dd MMM yyyy')}</p>
                    </div>
                    <p className="text-base font-bold text-destructive shrink-0 mr-2">₹{e.amount}</p>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive shrink-0" onClick={() => { if (confirm('Delete?')) deleteMutation.mutate(e.id); }}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  {e.description && (
                    <p className="text-xs text-muted-foreground mt-1.5 pl-0.5">{e.description}</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default Expenses;
