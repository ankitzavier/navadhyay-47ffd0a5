import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Search, MapPin, Clock, IndianRupee, ArrowLeft } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import StudentBottomNav from '@/components/StudentBottomNav';
import { motion } from 'framer-motion';

interface Library { id: string; name: string; address: string | null; total_seats: number; monthly_rate: number | null; hourly_rate: number | null; opening_time: string | null; closing_time: string | null; pricing_model: string; }
interface Hostel { id: string; name: string; address: string | null; city: string | null; rent: number | null; amenities: string[]; }
interface PG { id: string; name: string; address: string | null; city: string | null; rent: number | null; amenities: string[]; }

const StudentSearch = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  const [libraries, setLibraries] = useState<Library[]>([]);
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [pgs, setPgs] = useState<PG[]>([]);
  const [loading, setLoading] = useState(true);
  const type = searchParams.get('type') || 'library';

  useEffect(() => { const timer = setTimeout(() => setDebouncedQuery(query), 300); return () => clearTimeout(timer); }, [query]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      if (type === 'library') {
        let q = supabase.from('libraries').select('id, name, address, total_seats, monthly_rate, hourly_rate, opening_time, closing_time, pricing_model');
        if (debouncedQuery) q = q.or(`name.ilike.%${debouncedQuery}%,address.ilike.%${debouncedQuery}%`);
        const { data } = await q.limit(20);
        setLibraries(data || []);
      } else if (type === 'hostel') {
        let q = supabase.from('hostels').select('id, name, address, city, rent, amenities');
        if (debouncedQuery) q = q.or(`name.ilike.%${debouncedQuery}%,address.ilike.%${debouncedQuery}%,city.ilike.%${debouncedQuery}%`);
        const { data } = await q.limit(20);
        setHostels(data || []);
      } else {
        let q = supabase.from('pgs').select('id, name, address, city, rent, amenities');
        if (debouncedQuery) q = q.or(`name.ilike.%${debouncedQuery}%,address.ilike.%${debouncedQuery}%,city.ilike.%${debouncedQuery}%`);
        const { data } = await q.limit(20);
        setPgs(data || []);
      }
      setLoading(false);
    };
    fetchData();
  }, [debouncedQuery, type]);

  const typeLabel = type === 'hostel' ? 'Hostels' : type === 'pg' ? 'PG / Rooms' : 'Libraries';

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6 max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground">{typeLabel}</h1>
        </div>
        <div className="relative mb-5">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder={`Search ${typeLabel.toLowerCase()}...`} value={query} onChange={(e) => setQuery(e.target.value)} className="pl-10 h-11 rounded-xl" />
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>
        ) : type === 'library' ? (
          libraries.length === 0 ? <div className="text-center py-16"><p className="text-muted-foreground">No libraries found</p></div> : (
            <div className="space-y-3">
              {libraries.map((lib, i) => (
                <motion.div key={lib.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                  className="p-4 rounded-2xl bg-card border border-border cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => navigate(`/student/library/${lib.id}`)}>
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-foreground">{lib.name}</h3>
                    <Badge variant="secondary" className="text-xs">{lib.total_seats} seats</Badge>
                  </div>
                  {lib.address && <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-2"><MapPin className="w-3.5 h-3.5" /><span>{lib.address}</span></div>}
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    {lib.opening_time && lib.closing_time && <div className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /><span>{lib.opening_time.slice(0, 5)} - {lib.closing_time.slice(0, 5)}</span></div>}
                    <div className="flex items-center gap-1"><IndianRupee className="w-3.5 h-3.5" /><span>{lib.pricing_model === 'hourly' ? `₹${lib.hourly_rate}/hr` : `₹${lib.monthly_rate}/mo`}</span></div>
                  </div>
                </motion.div>
              ))}
            </div>
          )
        ) : type === 'hostel' ? (
          hostels.length === 0 ? <div className="text-center py-16"><p className="text-muted-foreground">No hostels found</p></div> : (
            <div className="space-y-3">
              {hostels.map((h, i) => (
                <motion.div key={h.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="p-4 rounded-2xl bg-card border border-border">
                  <h3 className="font-semibold text-foreground mb-1">{h.name}</h3>
                  {h.address && <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-1"><MapPin className="w-3.5 h-3.5" /><span>{h.address}</span></div>}
                  <div className="flex items-center gap-1 text-sm text-muted-foreground"><IndianRupee className="w-3.5 h-3.5" /><span>₹{h.rent}/mo</span></div>
                </motion.div>
              ))}
            </div>
          )
        ) : (
          pgs.length === 0 ? <div className="text-center py-16"><p className="text-muted-foreground">No PGs found</p></div> : (
            <div className="space-y-3">
              {pgs.map((p, i) => (
                <motion.div key={p.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="p-4 rounded-2xl bg-card border border-border">
                  <h3 className="font-semibold text-foreground mb-1">{p.name}</h3>
                  {p.address && <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-1"><MapPin className="w-3.5 h-3.5" /><span>{p.address}</span></div>}
                  <div className="flex items-center gap-1 text-sm text-muted-foreground"><IndianRupee className="w-3.5 h-3.5" /><span>₹{p.rent}/mo</span></div>
                </motion.div>
              ))}
            </div>
          )
        )}
      </div>
      <StudentBottomNav />
    </div>
  );
};

export default StudentSearch;
