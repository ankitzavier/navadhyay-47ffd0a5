import { googleNearby } from "@/lib/googleNearby.functions";
import { useState } from 'react';
import { ExternalLink, Loader2, MapPin, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

type Place = { id: string; name: string; address: string; rating: number | null; reviews: number; url: string | null };
const kinds = [{ k: 'library', l: 'Library' }, { k: 'pg', l: 'PG' }, { k: 'hostel', l: 'Hostel' }, { k: 'coaching', l: 'Coaching' }];

/** On-demand Google Places results (tap to load, to keep Google usage low). */
export default function GoogleNearby({ area }: { area: string }) {
  const [kind, setKind] = useState('library');
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const load = async (k = kind) => {
    if (!area.trim()) { setErr('Pehle search mein area ya city likho.'); return; }
    setKind(k); setLoading(true); setErr('');
    try {
      const data = await googleNearby({ data: { kind: k, area } });
      setPlaces(data.places);
    } catch {
      setErr('Google se data nahi mila, thodi der baad try karo.');
    } finally {
      setLoading(false);
    }
  };
  return (
    <section className="mt-6 rounded-2xl border border-border bg-card p-4" aria-label="Google nearby places">
      <p className="font-semibold">Google par aur jagah{area ? ` — ${area}` : ''}</p>
      <p className="text-xs text-muted-foreground">Ye Navadhyay par listed nahi hain; details Google Maps par khulti hain.</p>
      <div className="mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none]">
        {kinds.map(({ k, l }) => <Button key={k} size="sm" variant={places && kind === k ? 'default' : 'outline'} className="shrink-0 rounded-full" onClick={() => load(k)}>{l}</Button>)}
      </div>
      {loading && <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>}
      {err && <p className="mt-3 text-sm text-destructive">{err}</p>}
      {!loading && places && (places.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Koi result nahi mila.</p> :
        <ul className="mt-3 divide-y divide-border">{places.map((p) => (
          <li key={p.id}><a href={p.url ?? '#'} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 py-3">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span className="min-w-0 flex-1"><span className="block truncate font-medium">{p.name}</span><span className="block truncate text-xs text-muted-foreground">{p.address}</span>
              {p.rating && <span className="mt-0.5 flex items-center gap-1 text-xs"><Star className="h-3 w-3 fill-current text-primary" />{p.rating} ({p.reviews})</span>}</span>
            <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />
          </a></li>))}</ul>)}
      <p className="mt-2 text-[10px] text-muted-foreground">Data © Google</p>
    </section>
  );
}
