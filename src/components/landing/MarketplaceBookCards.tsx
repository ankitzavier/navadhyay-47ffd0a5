import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@/lib/router-compat';
import { BookOpen, MapPin, MessageCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { discoveryDetailPath, DISCOVERY_RETURN_KEY } from '@/lib/publicDiscovery';

type Hit = { kind: string; id: string; title: string; subtitle: string | null; city: string | null; price: number | null; image: string | null };

export default function MarketplaceBookCards() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data = [], isLoading } = useQuery({
    queryKey: ['landing-book-cards'],
    queryFn: async () => {
      const { data } = await supabase.rpc('search_public_discovery' as any, { _q: '', _limit: 40 });
      return ((data as Hit[]) || []).filter(h => h.kind === 'listing').slice(0, 8);
    },
  });

  const openChat = (id: string) => {
    const path = discoveryDetailPath('listing', id);
    if (user) return navigate(path);
    localStorage.setItem(DISCOVERY_RETURN_KEY, path);
    navigate('/auth?role=student&mode=signup');
  };

  if (isLoading) {
    return <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-72 rounded-2xl bg-muted animate-pulse" />)}</div>;
  }
  if (!data.length) return null;

  return (
    <div className="mt-10">
      <div className="flex items-end justify-between gap-4">
        <h3 className="text-xl md:text-2xl font-bold">Abhi available books</h3>
        <button onClick={() => navigate('/student/explore?type=books')} className="text-sm font-semibold text-accent hover:underline">Sab dekho</button>
      </div>
      <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
        {data.map(h => (
          <article key={h.id} className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
            <div className="aspect-[4/3] overflow-hidden bg-muted">
              {h.image
                ? <img src={h.image} alt={h.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                : <div className="flex h-full items-center justify-center"><BookOpen className="h-10 w-10 text-muted-foreground" /></div>}
            </div>
            <div className="flex flex-1 flex-col p-3 sm:p-4">
              <h4 className="font-semibold text-sm sm:text-base line-clamp-2">{h.title}</h4>
              {h.city && <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3" />{h.city}</p>}
              <p className="mt-2 text-lg font-bold">{h.price == null ? '—' : Number(h.price) === 0 ? 'Free' : `₹${Number(h.price).toLocaleString('en-IN')}`}</p>
              <button onClick={() => openChat(h.id)} className="mt-auto pt-3">
                <span className="inline-flex w-full items-center justify-center gap-1.5 h-10 rounded-full bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90">
                  <MessageCircle className="h-4 w-4" /> Chat with seller
                </span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
