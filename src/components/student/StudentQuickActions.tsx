import { useEffect, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { BookOpen, BedDouble, Library, ChevronRight, Search, Loader2, MapPin } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { discoveryDetailPath } from '@/lib/publicDiscovery';

const actions = [
  { icon: Library, title: 'Library', q: 'library', kinds: ['library'] },
  { icon: BedDouble, title: 'PG / Room', q: 'pg', kinds: ['pg', 'hostel'] },
  { icon: BookOpen, title: 'Books', q: 'book', kinds: ['listing'] },
];
type Row = { kind: string; id: string; title: string; subtitle: string | null; city: string | null; price: number | null };

export default function StudentQuickActions({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [tab, setTab] = useState(0);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const kinds = actions[tab].kinds;
    setLoading(true);
    const t = setTimeout(async () => {
      const { data } = await (supabase as any).rpc('search_public_discovery', { _q: q.trim() || '', _limit: 40 });
      setRows(((data as Row[]) || []).filter((r) => kinds.includes(r.kind)).slice(0, 8));
      setLoading(false);
    }, 300);
    return () => clearTimeout(t);
  }, [q, tab, open]);

  const go = (to: string) => { onOpenChange(false); navigate(to); };
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="top" className="max-h-[85vh] overflow-y-auto rounded-b-3xl">
        <SheetHeader><SheetTitle>Aaj kya dhoondhna hai?</SheetTitle></SheetHeader>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {actions.map(({ icon: Icon, title }, i) => (
            <button key={title} type="button" onClick={() => setTab(i)} aria-pressed={tab === i} className={`flex flex-col items-center gap-1 rounded-2xl border p-3 text-sm font-medium transition active:scale-95 ${tab === i ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-card'}`}>
              <Icon className="h-5 w-5" />{title}
            </button>
          ))}
        </div>
        <div className="relative mt-3">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Area, city ya pin code" className="h-11 rounded-full pl-9" aria-label="Quick search" />
        </div>
        <div className="mt-3 space-y-2">
          {loading ? <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
            : rows.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">Abhi koi result nahi. Dusra area try karo.</p>
            : rows.map((r) => (
              <button key={r.kind + r.id} type="button" onClick={() => go(discoveryDetailPath(r.kind as any, r.id))} className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-3 text-left hover:border-primary">
                <span className="flex-1 min-w-0"><span className="block truncate font-semibold">{r.title}</span><span className="flex items-center gap-1 truncate text-xs text-muted-foreground"><MapPin className="h-3 w-3" />{r.subtitle || r.city || '—'}</span></span>
                {r.price ? <span className="text-sm font-semibold text-primary">₹{r.price}</span> : null}
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
            ))}
          <button type="button" onClick={() => go(`/student/explore?q=${encodeURIComponent(q || actions[tab].q)}`)} className="w-full py-2 text-sm font-medium text-primary">Map par sab dekho →</button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
