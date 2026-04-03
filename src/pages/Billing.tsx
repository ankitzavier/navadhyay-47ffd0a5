import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import AdminLayout from '@/components/AdminLayout';
import { IndianRupee, CheckCircle, Clock, AlertCircle, Loader2, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

const Billing = () => {
  const { data: library } = useLibrary();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'all' | 'pending' | 'paid' | 'overdue'>('all');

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

  const markPaid = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from('billing_records').update({ status: 'paid' }).eq('id', id); if (error) throw error; },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['billing'] }); toast.success('Marked as paid'); },
  });

  const totalPending = records?.filter((r) => r.status === 'pending').reduce((s, r) => s + Number(r.amount), 0) ?? 0;
  const totalPaid = records?.filter((r) => r.status === 'paid').reduce((s, r) => s + Number(r.amount), 0) ?? 0;
  const totalOverdue = records?.filter((r) => r.status === 'overdue').reduce((s, r) => s + Number(r.amount), 0) ?? 0;

  return (
    <AdminLayout title="Billing">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <h1 className="text-xl font-bold text-foreground mb-4 md:hidden">Billing</h1>

        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4 text-center">
                <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center mx-auto mb-2">
                  <Clock className="w-5 h-5 text-warning" />
                </div>
                <p className="text-xl font-bold text-foreground">₹{totalPending}</p>
                <p className="text-xs text-muted-foreground">Pending</p>
              </CardContent>
            </Card>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4 text-center">
                <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center mx-auto mb-2">
                  <CheckCircle className="w-5 h-5 text-success" />
                </div>
                <p className="text-xl font-bold text-foreground">₹{totalPaid}</p>
                <p className="text-xs text-muted-foreground">Paid</p>
              </CardContent>
            </Card>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4 text-center">
                <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center mx-auto mb-2">
                  <AlertCircle className="w-5 h-5 text-destructive" />
                </div>
                <p className="text-xl font-bold text-foreground">₹{totalOverdue}</p>
                <p className="text-xs text-muted-foreground">Overdue</p>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Filters */}
        <div className="flex gap-2 mb-4">
          {(['all', 'pending', 'paid', 'overdue'] as const).map((f) => (
            <Button key={f} variant={filter === f ? 'default' : 'outline'} size="sm" onClick={() => setFilter(f)} className="capitalize">{f}</Button>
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
                <Card className="border-0 shadow-sm">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="font-semibold text-foreground">{(record.members as any)?.name ?? 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{record.description || record.billing_type}</p>
                        {record.period_start && record.period_end && (
                          <p className="text-[10px] text-muted-foreground mt-0.5">{record.period_start} → {record.period_end}</p>
                        )}
                        <div className="flex items-center gap-2 mt-1.5">
                          <Badge variant={record.status === 'paid' ? 'default' : record.status === 'pending' ? 'secondary' : 'destructive'} className="text-[10px]">
                            {record.status === 'paid' && <CheckCircle className="w-3 h-3 mr-1" />}
                            {record.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                            {record.status === 'overdue' && <AlertCircle className="w-3 h-3 mr-1" />}
                            {record.status}
                          </Badge>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-foreground">₹{record.amount}</p>
                        {record.status === 'pending' && (
                          <Button size="sm" variant="outline" className="mt-1 text-xs h-7" onClick={() => markPaid.mutate(record.id)} disabled={markPaid.isPending}>Mark Paid</Button>
                        )}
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
