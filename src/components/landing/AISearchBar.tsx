import { Sparkles, ArrowRight, Loader2, MapPin, ArrowUpRight } from 'lucide-react';
import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';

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

const AISearchBar = ({ autoFocus = false, compact = false }: { autoFocus?: boolean; compact?: boolean }) => {
  const [q, setQ] = useState('');
  const [sending, setSending] = useState(false);
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [asked, setAsked] = useState('');
  const navigate = useNavigate();

  const search = async (raw: string) => {
    const query = raw.trim();
    if (!query) {
      toast.error('Type a question to begin');
      return;
    }
    setSending(true);
    setAsked(query);
    try {
      localStorage.setItem('pending_ai_query', query);
    } catch {}
    const { data, error } = await supabase.rpc('search_public_discovery' as any, {
      _q: query,
      _limit: 6,
    });
    setSending(false);
    if (error) {
      toast.error('Search abhi busy hai — thodi der me try karo');
      setHits([]);
      return;
    }
    setHits((data as Hit[]) ?? []);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void search(q);
  };

  const openHit = (h: Hit) => {
    try {
      localStorage.setItem('pending_ai_query', asked);
    } catch {}
    toast.success('Sign in karke poori detail dekho');
    navigate('/auth?mode=signup');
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
          className="flex-1 bg-transparent outline-none text-sm sm:text-base placeholder:text-muted-foreground/70 min-w-0"
        />
        <button
          type="submit"
          disabled={sending}
          className={`shrink-0 inline-flex items-center justify-center rounded-full bg-gradient-indigo text-accent-foreground ${
            compact ? 'h-9 w-9' : 'h-11 w-11'
          } shadow-soft hover:opacity-90 transition-opacity disabled:opacity-60`}
          aria-label="Ask"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
        </button>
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
                  Doosra pincode ya sheher try karo — ya app khol ke poori list dekho.
                </p>
                <button
                  onClick={() => navigate('/auth?mode=signup')}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-accent"
                >
                  Open the app <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <>
                <p className="px-1 pb-2 text-[11px] text-muted-foreground">
                  <span className="text-accent font-semibold">Navadhyay AI</span> ne {hits!.length} option
                  dhoonde “{asked}” ke liye
                </p>
                <div className="grid sm:grid-cols-2 gap-1.5">
                  {hits!.map((h) => (
                    <button
                      key={`${h.kind}-${h.id}`}
                      onClick={() => openHit(h)}
                      className="flex items-center gap-3 p-2 rounded-xl hover:bg-muted transition-colors text-left"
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
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => navigate('/auth?mode=signup')}
                  className="mt-2 w-full h-10 rounded-xl bg-gradient-indigo text-accent-foreground text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  See all results <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AISearchBar;
