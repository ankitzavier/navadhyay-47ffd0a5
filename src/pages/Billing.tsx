import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import BottomNav from '@/components/BottomNav';
import { IndianRupee, CheckCircle, Clock, AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const Billing = () => {
  const { data: library } = useLibrary();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'all' | 'pending' | 'paid'>('all');

  const { data: records, isLoading } = useQuery({
    queryKey: ['billing', library?.id, filter],
    queryFn: async () => {
      if (!library) return [];
      let query = supabase
        .from('billing_records')
        .select('*, members(name, phone)')
        .eq('library_id', library.id)
        .order('created_at', { ascending: false });
      if (filter !== 'all') query = query.eq('status', filter);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: !!library,
  });

  const markPaid = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('billing_records')
        .update({ status: 'paid' })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['billing'] });
      toast.success('Marked as paid');
    },
  });

  const totalPending = records
    ?.filter((r) => r.status === 'pending')
    .reduce((s, r) => s + Number(r.amount), 0) ?? 0;

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="max-w-lg mx-auto px-4 py-6">
        <h1 className="text-xl font-bold text-foreground mb-2">Billing</h1>

        {/* Summary Card */}
        <Card className="border-0 shadow-sm mb-6 bg-accent/5">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-warning/10 flex items-center justify-center">
              <IndianRupee className="w-6 h-6 text-warning" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Pending Amount</p>
              <p className="text-2xl font-bold text-foreground">₹{totalPending}</p>
            </div>
          </CardContent>
        </Card>

        {/* Filters */}
        <div className="flex gap-2 mb-4">
          {(['all', 'pending', 'paid'] as const).map((f) => (
            <Button
              key={f}
              variant={filter === f ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter(f)}
              className="capitalize"
            >
              {f}
            </Button>
          ))}
        </div>

        {/* Records */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-accent" />
          </div>
        ) : records?.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No billing records</p>
          </div>
        ) : (
          <div className="space-y-3">
            {records?.map((record) => (
              <Card key={record.id} className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <p className="font-semibold text-foreground">
                        {(record.members as any)?.name ?? 'Unknown'}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {record.description || record.billing_type}
                      </p>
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
                        <Button
                          size="sm"
                          variant="outline"
                          className="mt-1 text-xs h-7"
                          onClick={() => markPaid.mutate(record.id)}
                          disabled={markPaid.isPending}
                        >
                          Mark Paid
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default Billing;
