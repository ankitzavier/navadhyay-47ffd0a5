import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Search, ArrowLeft, Sparkles, Plus, Lock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import StudentBottomNav from '@/components/StudentBottomNav';
import StudentDesktopShell from '@/components/student/StudentDesktopShell';
import { motion } from 'framer-motion';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';

interface Listing {
  id: string;
  title: string;
  type: string;
  description: string | null;
  price: number | null;
  city: string | null;
  area: string | null;
  image_url: string | null;
  image_urls: string[] | null;
  user_id: string;
  hide_address?: boolean | null;
  hide_contact?: boolean | null;
  approval_status?: string | null;
  flagged?: boolean | null;
}

// Map URL ?filter= aliases to internal filter keys
const ALIAS_TO_FILTER: Record<string, string> = {
  libraries: 'all', // libraries live on Discover, not in Explore — keep "all" but hint via banner
  rooms: 'room_rent',
  books: 'notes_books',
  notes: 'notes_books',
  tuitions: 'home_tuition',
  tuition: 'home_tuition',
  partner: 'find_partner',
};

const FILTERS = [
  { key: 'all', label: '🛍️ All' },
  { key: 'notes_books', label: '📚 Books' },
  { key: 'room_rent', label: '🪑 Rooms' },
  { key: 'home_tuition', label: '🎓 Tuition' },
  { key: 'coaching', label: '🏫 Coaching' },
  { key: 'service', label: '🔧 Services' },
  { key: 'find_partner', label: '🤝 Partner' },
  { key: 'free', label: '🎁 Free' },
  { key: 'under500', label: '💸 Under ₹500' },
];

const PAGE = 18;

const Explore = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialFilter = (() => {
    const q = searchParams.get('filter');
    if (!q) return 'all';
    return ALIAS_TO_FILTER[q] || q;
  })();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [filter, setFilter] = useState(initialFilter);
  const [items, setItems] = useState<Listing[]>([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => { const t = setTimeout(() => setDebounced(query), 300); return () => clearTimeout(t); }, [query]);

  const fetchPage = useCallback(async (reset: boolean) => {
    setLoading(true);
    const from = reset ? 0 : page * PAGE;
    const to = from + PAGE - 1;
    let q = supabase
      .from('listings')
      .select('id, title, type, description, price, city, area, image_url, image_urls, user_id, hide_address, hide_contact, approval_status, flagged')
      .neq('approval_status', 'rejected')
      .order('created_at', { ascending: false })
      .range(from, to) as any;

    if (filter === 'free') q = q.eq('price', 0);
    else if (filter === 'under500') q = q.lte('price', 500).gt('price', 0);
    else if (filter !== 'all') q = q.eq('type', filter);

    if (debounced) q = q.or(`title.ilike.%${debounced}%,description.ilike.%${debounced}%,city.ilike.%${debounced}%,area.ilike.%${debounced}%`);

    const { data } = await q;
    const next = (data || []) as Listing[];
    setHasMore(next.length === PAGE);
    setItems(prev => reset ? next : [...prev, ...next]);
    setLoading(false);
  }, [page, filter, debounced]);

  // Reset when filter / query changes
  useEffect(() => { setPage(0); fetchPage(true); /* eslint-disable-next-line */ }, [filter, debounced]);

  const loadMore = () => {
    if (loading || !hasMore) return;
    setPage(p => p + 1);
    setTimeout(() => fetchPage(false), 0);
  };

  const onRefresh = useCallback(async () => { setPage(0); await fetchPage(true); }, [fetchPage]);
  const { isRefreshing, pullDistance } = usePullToRefresh(onRefresh);

  // Infinite scroll observer
  useEffect(() => {
    const el = document.getElementById('explore-sentinel');
    if (!el) return;
    const io = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) loadMore();
    }, { rootMargin: '400px' });
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line
  }, [hasMore, loading]);

  const inner = (
    <>
      {/* Pull-to-refresh indicator */}
      {pullDistance > 0 && (
        <div style={{ height: pullDistance }} className="flex items-center justify-center text-xs text-muted-foreground">
          {isRefreshing ? 'Refreshing…' : pullDistance > 80 ? 'Release to refresh' : 'Pull to refresh'}
        </div>
      )}

      {/* Sticky header */}
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border lg:border-0 lg:static lg:bg-transparent">
        <div className="max-w-5xl mx-auto px-4 py-3 lg:px-0">
          <div className="flex items-center gap-2 mb-3">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
            <h1 className="text-lg font-bold text-foreground flex-1 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-accent" /> Marketplace
            </h1>
            <Button size="sm" className="gap-1 h-9" onClick={() => navigate('/student/create-listing')}>
              <Plus className="w-4 h-4" /> Sell
            </Button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search books, rooms, tuition…"
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="pl-10 h-11 rounded-2xl text-sm"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pt-3 pb-1 no-scrollbar">
            {FILTERS.map(f => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                  filter === f.key ? 'bg-accent text-accent-foreground shadow-sm' : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >{f.label}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="max-w-5xl mx-auto px-3 py-4 lg:px-0">
        {items.length === 0 && !loading ? (
          <div className="text-center py-20">
            <div className="text-5xl mb-3">🛒</div>
            <p className="text-sm text-foreground font-semibold">Nothing here yet</p>
            <p className="text-xs text-muted-foreground mt-1 mb-4">Be the first to post 🚀</p>
            <Button onClick={() => navigate('/student/create-listing')} className="gap-1">
              <Plus className="w-4 h-4" /> Post a listing
            </Button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-3">
              {items.map((l, i) => {
                const photo = (l.image_urls && l.image_urls[0]) || l.image_url;
                const hasPrivacy = l.hide_address || l.hide_contact;
                const underReview = l.flagged && l.approval_status === 'pending';
                return (
                  <motion.button
                    key={l.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.02, 0.3) }}
                    onClick={() => navigate(`/student/listings/${l.id}`)}
                    className="text-left rounded-2xl bg-card border border-border overflow-hidden hover:shadow-lg transition-shadow"
                  >
                    <div className="aspect-square bg-muted relative">
                      {photo ? (
                        <img src={photo} alt={l.title} className="w-full h-full object-cover" loading="lazy" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-4xl">📦</div>
                      )}
                      {l.price !== null && Number(l.price) === 0 && (
                        <Badge className="absolute top-2 left-2 bg-emerald-600 text-white text-[10px] border-0">FREE</Badge>
                      )}
                      {hasPrivacy && (
                        <Badge variant="secondary" className="absolute top-2 right-2 text-[9px] gap-0.5 px-1.5 py-0.5 bg-background/90 backdrop-blur">
                          <Lock className="w-2.5 h-2.5" /> Private
                        </Badge>
                      )}
                      {underReview && (
                        <Badge variant="secondary" className="absolute bottom-2 left-2 right-2 justify-center text-[9px] bg-amber-500/90 text-white border-0">
                          Under review
                        </Badge>
                      )}
                    </div>
                    <div className="p-2.5">
                      <p className="text-sm font-semibold text-foreground line-clamp-2 leading-tight min-h-[2.5rem]">{l.title}</p>
                      {(l.price !== null && l.price !== undefined && Number(l.price) > 0) && (
                        <p className="text-sm font-bold text-accent mt-1">₹{l.price}</p>
                      )}
                      {(l.area || l.city) && (
                        <p className="text-[10px] text-muted-foreground mt-0.5 truncate">📍 {[l.area, l.city].filter(Boolean).join(', ')}</p>
                      )}
                    </div>
                  </motion.button>
                );
              })}
            </div>
            <div id="explore-sentinel" className="h-10" />
            {loading && (
              <div className="text-center py-4 text-xs text-muted-foreground">Loading…</div>
            )}
            {!hasMore && items.length > 0 && (
              <div className="text-center py-6 text-xs text-muted-foreground">You've reached the end ✨</div>
            )}
          </>
        )}
      </div>
    </>
  );

  return (
    <StudentDesktopShell>
      <div className="min-h-screen bg-background pb-24 lg:pb-0 lg:min-h-0">
        {inner}
        <StudentBottomNav />
      </div>
    </StudentDesktopShell>
  );
};

export default Explore;
