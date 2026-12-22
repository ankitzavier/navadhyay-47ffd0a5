import { useEffect, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import LazyImage from '@/components/LazyImage';
import { Flame, Clock } from 'lucide-react';
import { getRecentlyViewed, type RecentItem } from '@/hooks/useRecentlyViewed';

const TrendingAndRecentStrip = () => {
  const navigate = useNavigate();
  const [recents, setRecents] = useState<RecentItem[]>([]);
  useEffect(() => { setRecents(getRecentlyViewed().slice(0, 10)); }, []);

  const { data: trending = [] } = useQuery({
    queryKey: ['trending-listings'],
    queryFn: async () => {
      const { data } = await supabase
        .from('listings')
        .select('id,title,price,image_url,image_urls,views')
        .eq('approval_status', 'approved')
        .eq('flagged', false)
        .is('sold_at', null)
        .order('views', { ascending: false })
        .limit(10);
      return (data || []).filter((l: any) => (l.views ?? 0) > 0);
    },
  });

  if (recents.length === 0 && trending.length === 0) return null;

  const Card = ({ id, title, image, price, badge }: { id: string; title: string; image?: string; price?: number | null; badge?: React.ReactNode }) => (
    <button
      onClick={() => navigate(`/student/listings/${id}`)}
      className="shrink-0 w-28 text-left rounded-xl overflow-hidden bg-card border border-border hover:shadow-md transition-all"
    >
      <div className="relative w-28 h-28 bg-muted">
        {image ? <LazyImage src={image} alt={title} className="w-full h-full" /> : <div className="w-full h-full flex items-center justify-center text-3xl">📦</div>}
        {badge && <div className="absolute top-1 left-1">{badge}</div>}
      </div>
      <div className="p-2">
        <p className="text-[11px] font-medium truncate">{title}</p>
        {price !== null && price !== undefined && (
          <p className="text-[11px] font-bold text-accent">{Number(price) === 0 ? 'Free' : `₹${price}`}</p>
        )}
      </div>
    </button>
  );

  return (
    <div className="space-y-4">
      {trending.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-orange-500" /> Trending
          </h2>
          <ScrollArea className="w-full whitespace-nowrap">
            <div className="flex gap-2 pb-2">
              {trending.map((l: any) => (
                <Card
                  key={l.id}
                  id={l.id}
                  title={l.title}
                  image={l.image_urls?.[0] || l.image_url}
                  price={l.price}
                  badge={<span className="text-[9px] bg-orange-500 text-white px-1.5 py-0.5 rounded-full font-bold">🔥 {l.views}</span>}
                />
              ))}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>
      )}
      {recents.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" /> Recently Viewed
          </h2>
          <ScrollArea className="w-full whitespace-nowrap">
            <div className="flex gap-2 pb-2">
              {recents.map((r) => (
                <Card key={r.id} id={r.id} title={r.title} image={r.image} price={r.price ?? undefined} />
              ))}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>
      )}
    </div>
  );
};

export default TrendingAndRecentStrip;
