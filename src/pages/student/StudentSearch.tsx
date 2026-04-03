import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Search, MapPin, Clock, IndianRupee } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import StudentBottomNav from '@/components/StudentBottomNav';

interface Library {
  id: string;
  name: string;
  address: string | null;
  total_seats: number;
  monthly_rate: number | null;
  hourly_rate: number | null;
  opening_time: string | null;
  closing_time: string | null;
  pricing_model: string;
}

const StudentSearch = () => {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [libraries, setLibraries] = useState<Library[]>([]);
  const [loading, setLoading] = useState(true);
  const type = searchParams.get('type') || 'library';

  useEffect(() => {
    const fetchLibraries = async () => {
      setLoading(true);
      let q = supabase.from('libraries').select('id, name, address, total_seats, monthly_rate, hourly_rate, opening_time, closing_time, pricing_model');
      if (query) {
        q = q.or(`name.ilike.%${query}%,address.ilike.%${query}%`);
      }
      const { data } = await q.limit(20);
      setLibraries(data || []);
      setLoading(false);
    };
    fetchLibraries();
  }, [query]);

  const typeLabel = type === 'hostel' ? 'Hostels' : type === 'pg' ? 'PG / Rooms' : 'Libraries';

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6">
        <h1 className="text-xl font-bold text-foreground mb-4">{typeLabel}</h1>
        <div className="relative mb-5">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={`Search ${typeLabel.toLowerCase()}...`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10 h-11 rounded-xl"
          />
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        ) : type !== 'library' ? (
          <div className="text-center py-16">
            <p className="text-muted-foreground">🚧 {typeLabel} coming soon!</p>
            <p className="text-sm text-muted-foreground mt-1">We're working hard to bring this to you.</p>
          </div>
        ) : libraries.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-muted-foreground">No libraries found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {libraries.map((lib) => (
              <div key={lib.id} className="p-4 rounded-2xl bg-card border border-border">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold text-foreground">{lib.name}</h3>
                  <Badge variant="secondary" className="text-xs">{lib.total_seats} seats</Badge>
                </div>
                {lib.address && (
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-2">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{lib.address}</span>
                  </div>
                )}
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  {lib.opening_time && lib.closing_time && (
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{lib.opening_time.slice(0, 5)} - {lib.closing_time.slice(0, 5)}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <IndianRupee className="w-3.5 h-3.5" />
                    <span>
                      {lib.pricing_model === 'hourly'
                        ? `₹${lib.hourly_rate}/hr`
                        : `₹${lib.monthly_rate}/mo`}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <StudentBottomNav />
    </div>
  );
};

export default StudentSearch;
