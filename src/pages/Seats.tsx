import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLibrary } from '@/hooks/useLibrary';
import { Card, CardContent } from '@/components/ui/card';
import BottomNav from '@/components/BottomNav';
import { Armchair, Loader2 } from 'lucide-react';

const Seats = () => {
  const { data: library } = useLibrary();

  const { data: seats, isLoading } = useQuery({
    queryKey: ['seats', library?.id],
    queryFn: async () => {
      if (!library) return [];
      const { data, error } = await supabase
        .from('seats')
        .select('*, members(name)')
        .eq('library_id', library.id)
        .order('seat_number');
      if (error) throw error;
      return data;
    },
    enabled: !!library,
    refetchInterval: 15000,
  });

  const occupied = seats?.filter((s) => s.is_occupied).length ?? 0;
  const total = seats?.length ?? 0;

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="max-w-lg mx-auto px-4 py-6">
        <h1 className="text-xl font-bold text-foreground mb-2">Seat Management</h1>
        <p className="text-sm text-muted-foreground mb-6">
          {occupied} occupied / {total} total seats
        </p>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-accent" />
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-2">
            {seats?.map((seat) => (
              <div
                key={seat.id}
                className={`aspect-square rounded-xl flex flex-col items-center justify-center text-xs font-medium transition-colors ${
                  seat.is_occupied
                    ? 'bg-accent text-accent-foreground'
                    : 'bg-muted text-muted-foreground'
                }`}
                title={seat.is_occupied && seat.members ? `${(seat.members as any).name}` : 'Available'}
              >
                <Armchair className="w-4 h-4 mb-0.5" />
                <span>{seat.seat_number}</span>
              </div>
            ))}
          </div>
        )}

        <Card className="border-0 shadow-sm mt-6">
          <CardContent className="p-4">
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-muted" />
                <span className="text-muted-foreground">Available</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-accent" />
                <span className="text-muted-foreground">Occupied</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      <BottomNav />
    </div>
  );
};

export default Seats;
