import { Sparkles, ArrowRight, Loader2, MapPin, ArrowUpRight } from 'lucide-react';
import { useEffect, useState, FormEvent } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { canOpenDiscoveryDetails, discoveryDetailPath, DISCOVERY_RETURN_KEY } from '@/lib/publicDiscovery';

const SUGGESTIONS = [
  'Library near Patna 800001 under ₹800/mo',
  'PG for girls in Kota with mess',
  'UPSC coaching in Delhi Mukherjee Nagar',
  'Sell my class 12 physics notes',
];

type Hit = {
  kind: 'listing' | 'library' | 'hostel' | 'pg';
  id: string;
  title: string;
  subtitle: string | null;
  city: string | null;
  pin_code: string | null;
  price: number | null;
  image: string | null;
  is_verified: boolean;
};

const KIND_LABEL: Record<Hit['kind'], string> = {
  listing: 'Marketplace',
  library: 'Library',
  hostel: 'Hostel',
  pg: 'PG',
};

const AISearchBar = ({ autoFocus = false, compact = false, initialQuery, browse = false }: { autoFocus?: boolean; compact?: boolean; initialQuery?: string; browse?: boolean }) => {
  const [q, setQ] = useState(initialQuery ?? '');
  const [sending, setSending] = useState(false);
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [asked, setAsked] = useState('');
  const navigate = useNavigate();
  const { user } = useAuth();

  const search = async (raw: string) => {
    const query = raw.trim();
    if (!query && !browse) {
      toast.error('Type a question to begin');
      return;
    }
    setSending(true);
    setAsked(query);
    try {
      localStorage.setItem('pending_ai_query', query);
    } catch {}
    try {
    const { data, error } = await supabase.rpc('search_public_discovery' as any, {
      _q: query,
      _limit: browse ? 24 : 6,
    });
    setSending(false);
    if (error) {
      toast.error('Search abhi busy hai — thodi der me try karo');
      setHits([]);
      return;
    }
    setHits((data as Hit[]) ?? []);
    } catch {
      toast.error('Search abhi busy hai — thodi der me try karo');
      setHits([]);
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (initialQuery !== undefined) {
      setQ(initialQuery);
      void search(initialQuery);
    }
  }, [initialQuery]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void search(q);
  };

  const openHit = (h: Hit) => {
    const path = discoveryDetailPath(h.kind, h.id);
    if (canOpenDiscoveryDetails(Boolean(user))) {
      navigate(path);
      return;
    }
    try {
      localStorage.setItem('pending_ai_query', asked);
      localStorage.setItem(DISCOVERY_RETURN_KEY, path);
    } catch {}
    toast.info('Poori details ke liye free account banao ya sign in karo');
    navigate('/auth?role=student&mode=signup');
  };

  return (
    <div className="w-full">
      <form
        onSubmit={submit}
        className={`group flex items-center gap-2 w-full rounded-full bg-card border border-border shadow-luxe pl-4 pr-1.5 ${
          compact ? 'h-12' : 'h-14'
        } focus-within:border-accent transition-colors`}
      >
        <Sparkles className={`w-4 h-4 text-accent shrink-0 ${sending ? 'animate-pulse' : ''}`} />
        <input
          autoFocus={autoFocus}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ask Navadhyay AI — library, PG, notes…"
          aria-label="Search library, PG, hostel or books"
          className="flex-1 bg-transparent outline-hidden text-sm sm:text-base placeholder:text-muted-foreground/70 min-w-0"
        />
        <Button
          type="submit"
          disabled={sending}
          className={`shrink-0 inline-flex items-center justify-center rounded-full bg-accent text-accent-foreground ${
            compact ? 'h-9 w-9' : 'h-11 w-11'
          } shadow-soft hover:opacity-90 transition-opacity disabled:opacity-60`}
          aria-label="Ask"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
        </Button>
      </form>

      {!compact && !hits && !sending && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => { setQ(s); void search(s); }}
              className="text-[11px] sm:text-xs px-3 py-1.5 rounded-full bg-secondary/60 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors border border-border/60"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* ── Live results ─────────────────────────────────────────────── */}
      <AnimatePresence>
        {(sending || hits) && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="mt-3 rounded-2xl border border-border bg-card p-3 shadow-soft"
          >
            {sending ? (
              <div className="grid sm:grid-cols-2 gap-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-2">
                    <div className="h-12 w-12 rounded-xl bg-muted animate-pulse" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 w-3/4 rounded bg-muted animate-pulse" />
                      <div className="h-2.5 w-1/2 rounded bg-muted animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            ) : hits && hits.length === 0 ? (
              <div className="p-3 text-center">
                <p className="text-sm font-semibold">Kuch nahi mila 🙈</p>
                <p className="text-xs text-muted-foreground mt-1">
                   Doosra pincode, sheher ya category try karo.
                </p>
                <Button variant="ghost"
                  onClick={() => { setQ(''); void search(''); }}
                  disabled={!browse}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-accent"
                >
                  Browse all <ArrowUpRight className="w-3 h-3" />
                </Button>
              </div>
            ) : (
              <>
                <p className="px-1 pb-2 text-[11px] text-muted-foreground">
                  <span className="text-accent font-semibold">Navadhyay</span> ne {hits?.length ?? 0} option
                  dhoonde “{asked}” ke liye
                </p>
                <div className="grid sm:grid-cols-2 gap-1.5">
                  {(hits ?? []).map((h) => (
                    <Button variant="ghost"
                      key={`${h.kind}-${h.id}`}
                      onClick={() => openHit(h)}
                      className="flex h-auto items-center justify-start gap-3 p-2 rounded-xl hover:bg-muted transition-colors text-left whitespace-normal"
                    >
                      <div className="h-12 w-12 rounded-xl bg-muted overflow-hidden shrink-0 flex items-center justify-center text-lg">
                        {h.image ? (
                          <img src={h.image} alt={h.title} loading="lazy" className="h-full w-full object-cover" />
                        ) : (
                          '📚'
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                          {KIND_LABEL[h.kind]}{h.is_verified ? ' · ⭐ Verified' : ''}
                        </p>
                        <p className="text-sm font-semibold truncate">{h.title}</p>
                        <p className="text-[11px] text-muted-foreground truncate flex items-center gap-1">
                          {(h.city || h.pin_code) && <MapPin className="w-3 h-3 shrink-0" />}
                          {[h.city, h.pin_code].filter(Boolean).join(' · ')}
                          {h.price ? ` · ₹${h.price}` : ''}
                        </p>
                      </div>
                    </Button>
                  ))}
                </div>
                {!browse && <Button
                  onClick={() => navigate(`/student/explore?q=${encodeURIComponent(asked)}`)}
                  className="mt-2 w-full h-10 rounded-xl bg-accent text-accent-foreground text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  See all results <ArrowRight className="w-4 h-4" />
                </Button>}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AISearchBar;
