import { ArrowLeft, MapPin, Phone, MessageCircle, IndianRupee, BadgeCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import LazyImage from '@/components/LazyImage';
import MapPreview from '@/components/maps/MapPreview';
import { FeedCardSkeleton } from '@/components/ContentSkeleton';

type Place = {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  rent: number | null;
  amenities: string[] | null;
  images: string[] | null;
  owner_id: string;
  latitude: number | null;
  longitude: number | null;
};

export default function PlaceDetail() {
  const { kind, id } = useParams<{ kind: string; id: string }>();
  const navigate = useNavigate();
  const [place, setPlace] = useState<Place | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const table = kind === 'hostel' ? 'hostels' : kind === 'pg' ? 'pgs' : null;
  const label = kind === 'hostel' ? 'Hostel' : 'PG';

  useEffect(() => {
    if (!table || !id) { setNotFound(true); setLoading(false); return; }
    (async () => {
      const { data, error } = await supabase
        .from(table)
        .select('id, name, address, city, rent, amenities, images, owner_id, latitude, longitude')
        .eq('id', id)
        .eq('is_active', true)
        .maybeSingle();
      if (error || !data) { setNotFound(true); setLoading(false); return; }
      setPlace(data as Place);
      setLoading(false);
      void (supabase as any).rpc('increment_place_views', { _kind: kind, _id: id });
      const { data: ph } = await (supabase as any).rpc(kind === 'hostel' ? 'get_hostel_phone' : 'get_pg_phone', kind === 'hostel' ? { _hostel_id: id } : { _pg_id: id });
      if (ph) setPhone(ph as string);
    })();
  }, [table, id, kind]);

  if (loading) {
    return <div className="min-h-screen bg-background p-4 space-y-3"><FeedCardSkeleton /><FeedCardSkeleton /></div>;
  }

  if (notFound || !place) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg font-semibold">Yeh {label} ab available nahi hai</p>
        <Button onClick={() => navigate('/student/explore')}>Explore par wapas jao</Button>
      </div>
    );
  }

  const images = (place.images ?? []).filter(Boolean);

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-20 bg-background/90 backdrop-blur border-b border-border">
        <div className="max-w-3xl mx-auto flex items-center gap-3 px-4 h-14">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <p className="text-sm font-semibold truncate">{label} details</p>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-5 space-y-5">
        {images.length > 0 && (
          <div className="flex gap-3 overflow-x-auto no-scrollbar rounded-2xl">
            {images.map((src, i) => (
              <div key={i} className="h-56 w-80 shrink-0 rounded-2xl overflow-hidden bg-muted">
                <LazyImage src={src} alt={`${place.name} photo ${i + 1}`} className="h-full w-full object-cover" />
              </div>
            ))}
          </div>
        )}

        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold">{place.name}</h1>
            <BadgeCheck className="w-5 h-5 text-accent shrink-0" />
          </div>
          {(place.address || place.city) && (
            <p className="mt-1.5 flex items-start gap-1.5 text-sm text-muted-foreground">
              <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
              {[place.address, place.city].filter(Boolean).join(', ')}
            </p>
          )}
          {place.rent != null && (
            <p className="mt-3 flex items-center gap-1 text-xl font-bold text-foreground">
              <IndianRupee className="w-5 h-5" />{place.rent.toLocaleString('en-IN')}
              <span className="text-sm font-normal text-muted-foreground">/month</span>
            </p>
          )}
        </div>

        {place.amenities && place.amenities.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold mb-2">Facilities</h2>
            <div className="flex flex-wrap gap-2">
              {place.amenities.map((a) => (
                <span key={a} className="px-3 py-1.5 rounded-full bg-secondary text-xs font-medium">{a}</span>
              ))}
            </div>
          </section>
        )}

        {place.latitude != null && place.longitude != null && (
          <section>
            <h2 className="text-sm font-semibold mb-2">Location</h2>
            <MapPreview query={`${place.latitude},${place.longitude}`} />
          </section>
        )}

        <div className="fixed bottom-0 inset-x-0 z-20 border-t border-border bg-background/95 backdrop-blur">
          <div className="max-w-3xl mx-auto flex gap-3 px-4 py-3">
            <Button
              className="flex-1 h-11 rounded-xl gap-2"
              onClick={() => navigate(`/student/chat-hub?to=${place.owner_id}`)}
            >
              <MessageCircle className="w-4 h-4" /> Chat with owner
            </Button>
            {phone && (
              <Button variant="outline" className="h-11 rounded-xl gap-2" asChild>
                <a href={`tel:${phone}`}><Phone className="w-4 h-4" /> Call</a>
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
