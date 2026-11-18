import { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, X, Star, Camera, Compass, Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

export type PosterType = 'all' | 'student' | 'admin' | 'people';

export type SortKey = 'newest' | 'price_asc' | 'price_desc' | 'most_reviewed';
export type PostedWithinKey = 'any' | '24h' | '7d' | '30d';

export interface MarketplaceFilters {
  query: string;
  city: string;
  pinCode: string;
  area: string;
  priceRange: [number, number];
  verifiedOnly: boolean;
  hasPhotoOnly: boolean;
  postedWithin: PostedWithinKey;
  sortBy: SortKey;
  posterType: PosterType;
}

export const DEFAULT_FILTERS: MarketplaceFilters = {
  query: '',
  city: '',
  pinCode: '',
  area: '',
  priceRange: [0, 10000],
  verifiedOnly: false,
  hasPhotoOnly: false,
  postedWithin: 'any',
  sortBy: 'newest',
  posterType: 'all',
};

const POSTER_OPTIONS: { key: PosterType; label: string }[] = [
  { key: 'all', label: '🛍️ All' },
  { key: 'student', label: '🎓 Student' },
  { key: 'admin', label: '🏫 Business' },
  { key: 'people', label: '👥 Friends' },
];

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'newest', label: 'Newest' },
  { key: 'price_asc', label: 'Price ↑' },
  { key: 'price_desc', label: 'Price ↓' },
  { key: 'most_reviewed', label: 'Reviewed' },
];

const POSTED_OPTIONS: { key: PostedWithinKey; label: string }[] = [
  { key: 'any', label: 'Anytime' },
  { key: '24h', label: '24h' },
  { key: '7d', label: '7d' },
  { key: '30d', label: '30d' },
];

interface Props {
  value: MarketplaceFilters;
  onChange: (next: MarketplaceFilters) => void;
  /** sessionStorage key to persist filter state across navigations */
  persistKey?: string;
  placeholder?: string;
  resultCount?: number;
  /** Optional Naina shortcut shown next to the filter button */
  onAskNaina?: () => void;
  /** Hide filter/assistant buttons until the user focuses the search box */
  revealOnFocus?: boolean;
  onFocus?: () => void;
}

const MarketplaceSearchBar = ({ value, onChange, persistKey, placeholder = 'Search…', resultCount, onAskNaina, revealOnFocus, onFocus }: Props) => {
  const [touched, setTouched] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [localQuery, setLocalQuery] = useState(value.query);

  // Hydrate from sessionStorage once — but never clobber an incoming query
  // (e.g. arriving from Home search with ?q=...)
  useEffect(() => {
    if (!persistKey) return;
    try {
      const raw = sessionStorage.getItem(persistKey);
      if (raw) {
        const saved = JSON.parse(raw) as MarketplaceFilters;
        const incomingQuery = value.query;
        const merged = { ...DEFAULT_FILTERS, ...saved, ...(incomingQuery ? { query: incomingQuery } : {}) };
        onChange(merged);
        setLocalQuery(merged.query || '');
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [persistKey]);

  // Persist on change
  useEffect(() => {
    if (!persistKey) return;
    try { sessionStorage.setItem(persistKey, JSON.stringify(value)); } catch {}
  }, [persistKey, value]);

  // Debounced search input → parent
  useEffect(() => {
    const t = setTimeout(() => {
      if (localQuery !== value.query) onChange({ ...value, query: localQuery });
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localQuery]);

  // Sync external query → local
  useEffect(() => { setLocalQuery(value.query); }, [value.query]);

  const update = (patch: Partial<MarketplaceFilters>) => onChange({ ...value, ...patch });

  // Build active chips
  const chips: { key: string; label: string; clear: () => void }[] = [];
  if (value.city) chips.push({ key: 'city', label: `📍 ${value.city}`, clear: () => update({ city: '' }) });
  if (value.pinCode) chips.push({ key: 'pin', label: `📮 ${value.pinCode}`, clear: () => update({ pinCode: '' }) });
  if (value.area) chips.push({ key: 'area', label: `🏘️ ${value.area}`, clear: () => update({ area: '' }) });
  if (value.priceRange[0] > 0 || value.priceRange[1] < 10000)
    chips.push({ key: 'price', label: `💰 ₹${value.priceRange[0]}–₹${value.priceRange[1]}`, clear: () => update({ priceRange: [0, 10000] }) });
  if (value.verifiedOnly) chips.push({ key: 'verified', label: '⭐ Verified', clear: () => update({ verifiedOnly: false }) });
  if (value.hasPhotoOnly) chips.push({ key: 'photo', label: '📷 Photo', clear: () => update({ hasPhotoOnly: false }) });
  if (value.postedWithin !== 'any')
    chips.push({ key: 'posted', label: `🕒 ${POSTED_OPTIONS.find(o => o.key === value.postedWithin)!.label}`, clear: () => update({ postedWithin: 'any' }) });
  if (value.sortBy !== 'newest')
    chips.push({ key: 'sort', label: `↕ ${SORT_OPTIONS.find(o => o.key === value.sortBy)!.label}`, clear: () => update({ sortBy: 'newest' }) });
  if (value.posterType !== 'all')
    chips.push({ key: 'poster', label: POSTER_OPTIONS.find(o => o.key === value.posterType)!.label, clear: () => update({ posterType: 'all' }) });

  const reset = () => {
    onChange({ ...DEFAULT_FILTERS });
    setLocalQuery('');
  };

  return (
    <div className="space-y-2">
      {/* Search + filter trigger */}
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            aria-label="Search listings"
            value={localQuery}
            onChange={(e) => setLocalQuery(e.target.value)}
            onFocus={() => { setTouched(true); onFocus?.(); }}
            placeholder={placeholder}
            className="pl-10 h-12 rounded-full text-[15px] bg-muted/60 border-transparent focus-visible:bg-card"
          />
          {localQuery && (
            <button
              onClick={() => setLocalQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
          <SheetTrigger asChild>
            <Button aria-label="Filter results" title="Filter results" variant="outline" size="icon" className={`h-12 w-12 rounded-full relative shrink-0 ${revealOnFocus && !touched && !localQuery ? 'hidden' : ''}`}>
              <SlidersHorizontal className="w-4 h-4" />
              {chips.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-accent text-accent-foreground text-[9px] font-bold flex items-center justify-center">
                  {chips.length}
                </span>
              )}
            </Button>
          </SheetTrigger>
          {onAskNaina && (!revealOnFocus || touched || !!localQuery) && (
            <button
              type="button"
              onClick={onAskNaina}
              aria-label="Ask Naina"
              title="Ask Naina — your shopping assistant"
              className="relative h-11 w-11 rounded-lg bg-accent text-accent-foreground shadow-sm flex items-center justify-center shrink-0 active:scale-95 transition-transform"
            >
              <Compass className="w-4 h-4" />
              <Sparkles className="w-2.5 h-2.5 absolute top-1.5 right-1.5 text-accent-foreground/90" />
            </button>
          )}
          <SheetContent side="bottom" className="rounded-t-3xl max-h-[85vh] overflow-y-auto">
            <SheetHeader>
              <SheetTitle>Refine results</SheetTitle>
            </SheetHeader>
            <div className="space-y-5 py-4">
              {/* Poster type segmented */}
              <div>
                <Label className="text-xs mb-2 block">Show posts from</Label>
                <div className="grid grid-cols-4 gap-1.5">
                  {POSTER_OPTIONS.map((o) => (
                    <button
                      key={o.key}
                      onClick={() => update({ posterType: o.key })}
                      className={`px-2 py-2 rounded-lg text-[11px] font-semibold border-2 transition ${
                        value.posterType === o.key ? 'border-accent bg-accent/10 text-accent' : 'border-border text-muted-foreground'
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Location */}
              <div className="space-y-3">
                <p className="text-[11px] uppercase tracking-wide font-semibold text-muted-foreground">Location</p>
                <div>
                  <Label className="text-xs">City</Label>
                  <Input value={value.city} onChange={(e) => update({ city: e.target.value })} placeholder="e.g. Patna" className="mt-1 h-10" />
                </div>
                <div>
                  <Label className="text-xs">Pin code</Label>
                  <Input
                    value={value.pinCode}
                    onChange={(e) => update({ pinCode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="6-digit"
                    className="mt-1 h-10"
                  />
                </div>
                <div>
                  <Label className="text-xs">Mohalla / Area</Label>
                  <Input value={value.area} onChange={(e) => update({ area: e.target.value })} placeholder="e.g. Boring Road" className="mt-1 h-10" />
                </div>
              </div>

              {/* Price */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs">Price range</Label>
                  <span className="text-xs font-medium text-foreground">₹{value.priceRange[0]} – ₹{value.priceRange[1]}</span>
                </div>
                <Slider
                  value={value.priceRange}
                  onValueChange={(v) => update({ priceRange: [v[0], v[1]] as [number, number] })}
                  min={0}
                  max={10000}
                  step={100}
                />
              </div>

              {/* Sort */}
              <div>
                <Label className="text-xs mb-2 block">Sort by</Label>
                <div className="grid grid-cols-4 gap-1.5">
                  {SORT_OPTIONS.map((s) => (
                    <button
                      key={s.key}
                      onClick={() => update({ sortBy: s.key })}
                      className={`px-2 py-2 rounded-lg text-[11px] font-medium border-2 transition ${
                        value.sortBy === s.key ? 'border-accent bg-accent/10 text-accent' : 'border-border text-muted-foreground'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Posted within */}
              <div>
                <Label className="text-xs mb-2 block">Posted within</Label>
                <div className="grid grid-cols-4 gap-1.5">
                  {POSTED_OPTIONS.map((o) => (
                    <button
                      key={o.key}
                      onClick={() => update({ postedWithin: o.key })}
                      className={`px-2 py-2 rounded-lg text-[11px] font-medium border-2 transition ${
                        value.postedWithin === o.key ? 'border-accent bg-accent/10 text-accent' : 'border-border text-muted-foreground'
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quality toggles */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-500" />
                  <Label htmlFor="msb-verified" className="text-sm">Verified only</Label>
                </div>
                <Switch id="msb-verified" checked={value.verifiedOnly} onCheckedChange={(c) => update({ verifiedOnly: c })} />
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                <div className="flex items-center gap-2">
                  <Camera className="w-4 h-4 text-accent" />
                  <Label htmlFor="msb-photo" className="text-sm">Has photo only</Label>
                </div>
                <Switch id="msb-photo" checked={value.hasPhotoOnly} onCheckedChange={(c) => update({ hasPhotoOnly: c })} />
              </div>

              <div className="flex gap-2 pt-2">
                <Button variant="outline" className="flex-1" onClick={reset}>Reset</Button>
                <Button className="flex-1" onClick={() => setFilterOpen(false)}>
                  {typeof resultCount === 'number' ? `Show ${resultCount} results` : 'Apply'}
                </Button>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Active filter chips */}
      {chips.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar items-center">
          {chips.map((c) => (
            <Badge key={c.key} variant="secondary" className="text-[11px] gap-1 pr-1 whitespace-nowrap shrink-0">
              {c.label}
              <button onClick={c.clear} className="ml-0.5 rounded-full hover:bg-background p-0.5" aria-label={`Clear ${c.label}`}>
                <X className="w-3 h-3" />
              </button>
            </Badge>
          ))}
          {chips.length >= 2 && (
            <button onClick={reset} className="text-[10px] text-destructive font-medium ml-1 shrink-0">
              Clear all
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default MarketplaceSearchBar;
