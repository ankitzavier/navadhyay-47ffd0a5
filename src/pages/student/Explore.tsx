import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, ArrowLeft, Sparkles, Plus, Lock, SlidersHorizontal, X, Star, Camera } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import StudentBottomNav from '@/components/StudentBottomNav';
import StudentDesktopShell from '@/components/student/StudentDesktopShell';
import UsernameLabel from '@/components/UsernameLabel';
import { motion } from 'framer-motion';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';

// ─────────────────────────────────────────────────────────────────────────────
// Types — feed items are normalised into a single shape so the grid is uniform
// ─────────────────────────────────────────────────────────────────────────────
type FeedKind = 'listing' | 'library' | 'hostel' | 'pg';

interface FeedItem {
  id: string;
  kind: FeedKind;
  title: string;
  subType?: string | null;          // listing.type, library.business_type, etc.
  price: number | null;
  city: string | null;
  area: string | null;
  pin_code: string | null;
  image: string | null;
  user_id?: string | null;          // for listings (poster)
  hide_address?: boolean;
  hide_contact?: boolean;
  approval_status?: string;
  flagged?: boolean;
  is_verified?: boolean;
  created_at: string;
}

interface ProfileMini {
  user_id: string;
  username: string | null;
  display_name: string | null;
}

const ALIAS_TO_FILTER: Record<string, string> = {
  libraries: 'library',
  rooms: 'room_rent',
  books: 'notes_books',
  notes: 'notes_books',
  tuitions: 'home_tuition',
  tuition: 'home_tuition',
  partner: 'find_partner',
  hostel: 'hostel',
  pg: 'pg',
};

const CATEGORY_FILTERS = [
  { key: 'all', label: '🛍️ All' },
  { key: 'library', label: '🏫 Library' },
  { key: 'hostel', label: '🏨 Hostel' },
  { key: 'pg', label: '🏠 PG' },
  { key: 'notes_books', label: '📚 Books' },
  { key: 'room_rent', label: '🪑 Rooms' },
  { key: 'home_tuition', label: '🎓 Tuition' },
  { key: 'coaching', label: '🏫 Coaching' },
  { key: 'service', label: '🔧 Services' },
  { key: 'find_partner', label: '🤝 Partner' },
  { key: 'free', label: '🎁 Free' },
  { key: 'under500', label: '💸 Under ₹500' },
];

const MARKET_MODES = [
  { key: 'all', label: '🛍️ All', hint: 'Everything' },
  { key: 'student', label: '🎓 Student', hint: 'Peer posts' },
  { key: 'admin', label: '🏫 Business', hint: 'Verified businesses' },
] as const;

const KIND_BADGE: Record<FeedKind, { emoji: string; label: string }> = {
  listing: { emoji: '🛍️', label: 'Listing' },
  library: { emoji: '🏫', label: 'Library' },
  hostel:  { emoji: '🏨', label: 'Hostel' },
  pg:      { emoji: '🏠', label: 'PG' },
};

const POSTED_WITHIN_OPTIONS = [
  { key: 'any', label: 'Anytime', days: null },
  { key: '24h', label: '24h', days: 1 },
  { key: '7d',  label: '7 days', days: 7 },
  { key: '30d', label: '30 days', days: 30 },
] as const;

const SORT_OPTIONS = [
  { key: 'newest', label: 'Newest' },
  { key: 'price_asc', label: 'Price: Low → High' },
  { key: 'price_desc', label: 'Price: High → Low' },
] as const;

const Explore = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const initialFilter = (() => {
    const q = searchParams.get('filter');
    if (!q) return 'all';
    return ALIAS_TO_FILTER[q] || q;
  })();

  // Top-level state
  const [marketMode, setMarketMode] = useState<typeof MARKET_MODES[number]['key']>('all');
  const [filter, setFilter] = useState(initialFilter);
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');

  // Filter sheet state
  const [filterOpen, setFilterOpen] = useState(false);
  const [city, setCity] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [areaQ, setAreaQ] = useState('');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 10000]);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [hasPhotoOnly, setHasPhotoOnly] = useState(false);
  const [postedWithin, setPostedWithin] = useState<typeof POSTED_WITHIN_OPTIONS[number]['key']>('any');
  const [sortBy, setSortBy] = useState<typeof SORT_OPTIONS[number]['key']>('newest');

  // Loading / data
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<FeedItem[]>([]);

  // Look up admin user_ids once for the marketplace mode filter
  const { data: adminUserIds = [] } = useQuery({
    queryKey: ['admin-user-ids'],
    queryFn: async () => {
      const { data } = await supabase.from('user_roles').select('user_id').eq('role', 'admin');
      return (data || []).map((r: any) => r.user_id) as string[];
    },
    staleTime: 10 * 60_000,
  });

  // Debounce search
  useEffect(() => { const t = setTimeout(() => setDebounced(query), 300); return () => clearTimeout(t); }, [query]);

  // Decide which entity types to fetch given current category filter
  const entityToggles = useMemo(() => {
    // Listings cover all the type-keyed categories (notes_books, room_rent, etc.)
    // and also free / under500 which apply to listings only.
    const listingTypes: string[] = [];
    let fetchListings = true;
    let fetchLibraries = true;
    let fetchHostels = true;
    let fetchPgs = true;

    switch (filter) {
      case 'all':
        break;
      case 'library':
        fetchListings = false; fetchHostels = false; fetchPgs = false; break;
      case 'hostel':
        fetchListings = false; fetchLibraries = false; fetchPgs = false; break;
      case 'pg':
        fetchListings = false; fetchLibraries = false; fetchHostels = false; break;
      case 'free':
      case 'under500':
        fetchLibraries = false; fetchHostels = false; fetchPgs = false; break;
      default:
        // a specific listing.type — no libs/hostels/pgs
        fetchLibraries = false; fetchHostels = false; fetchPgs = false;
        listingTypes.push(filter);
    }

    // Marketplace mode trims entities further
    if (marketMode === 'student') {
      fetchLibraries = false; fetchHostels = false; fetchPgs = false;
    }
    return { fetchListings, fetchLibraries, fetchHostels, fetchPgs, listingTypes };
  }, [filter, marketMode]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const sinceISO = (() => {
      const opt = POSTED_WITHIN_OPTIONS.find(o => o.key === postedWithin);
      if (!opt?.days) return null;
      return new Date(Date.now() - opt.days * 86400_000).toISOString();
    })();

    const { fetchListings, fetchLibraries, fetchHostels, fetchPgs, listingTypes } = entityToggles;
    const out: FeedItem[] = [];

    // ── Listings ────────────────────────────────────────────────────────────
    if (fetchListings) {
      let q = supabase
        .from('listings')
        .select('id, title, type, description, price, city, area, pin_code, image_url, image_urls, user_id, hide_address, hide_contact, approval_status, flagged, created_at')
        .neq('approval_status', 'rejected') as any;

      if (listingTypes.length) q = q.in('type', listingTypes);
      if (filter === 'free') q = q.eq('price', 0);
      if (filter === 'under500') q = q.lte('price', 500).gt('price', 0);
      if (debounced) q = q.or(`title.ilike.%${debounced}%,description.ilike.%${debounced}%,city.ilike.%${debounced}%,area.ilike.%${debounced}%`);
      if (city) q = q.ilike('city', `%${city}%`);
      if (pinCode) q = q.ilike('pin_code', `%${pinCode}%`);
      if (areaQ) q = q.ilike('area', `%${areaQ}%`);
      if (priceRange[0] > 0) q = q.gte('price', priceRange[0]);
      if (priceRange[1] < 10000) q = q.lte('price', priceRange[1]);
      if (sinceISO) q = q.gte('created_at', sinceISO);
      q = q.order('created_at', { ascending: false }).limit(60);

      const { data } = await q;
      let rows = (data || []) as any[];

      // Marketplace mode filter on poster role
      if (marketMode === 'student' && adminUserIds.length) {
        rows = rows.filter(r => !adminUserIds.includes(r.user_id));
      } else if (marketMode === 'admin' && adminUserIds.length) {
        rows = rows.filter(r => adminUserIds.includes(r.user_id));
      }

      for (const r of rows) {
        const photo = (r.image_urls && r.image_urls[0]) || r.image_url || null;
        if (hasPhotoOnly && !photo) continue;
        out.push({
          id: r.id,
          kind: 'listing',
          title: r.title,
          subType: r.type,
          price: r.price,
          city: r.city,
          area: r.area,
          pin_code: r.pin_code,
          image: photo,
          user_id: r.user_id,
          hide_address: r.hide_address,
          hide_contact: r.hide_contact,
          approval_status: r.approval_status,
          flagged: r.flagged,
          created_at: r.created_at,
        });
      }
    }

    // ── Libraries (incl. coaching) ──────────────────────────────────────────
    if (fetchLibraries) {
      let q = supabase
        .from('libraries')
        .select('id, name, business_type, monthly_rate, hourly_rate, city, area, pin_code, address, images, is_verified, approval_status, created_at')
        .eq('approval_status', 'approved') as any;
      if (debounced) q = q.or(`name.ilike.%${debounced}%,address.ilike.%${debounced}%,city.ilike.%${debounced}%`);
      if (city) q = q.ilike('city', `%${city}%`);
      if (pinCode) q = q.ilike('pin_code', `%${pinCode}%`);
      if (areaQ) q = q.ilike('area', `%${areaQ}%`);
      if (verifiedOnly) q = q.eq('is_verified', true);
      if (sinceISO) q = q.gte('created_at', sinceISO);
      q = q.order('created_at', { ascending: false }).limit(40);

      const { data } = await q;
      for (const r of (data || []) as any[]) {
        const photo = r.images && r.images.length ? r.images[0] : null;
        if (hasPhotoOnly && !photo) continue;
        const price = r.monthly_rate ?? r.hourly_rate ?? null;
        if (price !== null) {
          if (priceRange[0] > 0 && price < priceRange[0]) continue;
          if (priceRange[1] < 10000 && price > priceRange[1]) continue;
        }
        out.push({
          id: r.id,
          kind: 'library',
          title: r.name,
          subType: r.business_type,
          price,
          city: r.city,
          area: r.area,
          pin_code: r.pin_code,
          image: photo,
          is_verified: r.is_verified,
          approval_status: r.approval_status,
          created_at: r.created_at,
        });
      }
    }

    // ── Hostels ─────────────────────────────────────────────────────────────
    if (fetchHostels) {
      let q = supabase
        .from('hostels')
        .select('id, name, city, address, rent, images, created_at') as any;
      if (debounced) q = q.or(`name.ilike.%${debounced}%,city.ilike.%${debounced}%,address.ilike.%${debounced}%`);
      if (city) q = q.ilike('city', `%${city}%`);
      if (sinceISO) q = q.gte('created_at', sinceISO);
      q = q.order('created_at', { ascending: false }).limit(40);

      const { data } = await q;
      for (const r of (data || []) as any[]) {
        const photo = r.images && r.images.length ? r.images[0] : null;
        if (hasPhotoOnly && !photo) continue;
        const price = r.rent ?? null;
        if (price !== null) {
          if (priceRange[0] > 0 && price < priceRange[0]) continue;
          if (priceRange[1] < 10000 && price > priceRange[1]) continue;
        }
        out.push({
          id: r.id,
          kind: 'hostel',
          title: r.name,
          price,
          city: r.city,
          area: null,
          pin_code: null,
          image: photo,
          created_at: r.created_at,
        });
      }
    }

    // ── PGs ─────────────────────────────────────────────────────────────────
    if (fetchPgs) {
      let q = supabase
        .from('pgs')
        .select('id, name, city, address, rent, images, created_at') as any;
      if (debounced) q = q.or(`name.ilike.%${debounced}%,city.ilike.%${debounced}%,address.ilike.%${debounced}%`);
      if (city) q = q.ilike('city', `%${city}%`);
      if (sinceISO) q = q.gte('created_at', sinceISO);
      q = q.order('created_at', { ascending: false }).limit(40);

      const { data } = await q;
      for (const r of (data || []) as any[]) {
        const photo = r.images && r.images.length ? r.images[0] : null;
        if (hasPhotoOnly && !photo) continue;
        const price = r.rent ?? null;
        if (price !== null) {
          if (priceRange[0] > 0 && price < priceRange[0]) continue;
          if (priceRange[1] < 10000 && price > priceRange[1]) continue;
        }
        out.push({
          id: r.id,
          kind: 'pg',
          title: r.name,
          price,
          city: r.city,
          area: null,
          pin_code: null,
          image: photo,
          created_at: r.created_at,
        });
      }
    }

    // ── Sort merged feed ────────────────────────────────────────────────────
    out.sort((a, b) => {
      if (sortBy === 'price_asc') return (a.price ?? Infinity) - (b.price ?? Infinity);
      if (sortBy === 'price_desc') return (b.price ?? -Infinity) - (a.price ?? -Infinity);
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    setItems(out);
    setLoading(false);
  }, [debounced, entityToggles, city, pinCode, areaQ, priceRange, verifiedOnly, hasPhotoOnly, postedWithin, sortBy, marketMode, adminUserIds, filter]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Real-time subscriptions on listings + libraries — refresh feed quietly
  useEffect(() => {
    const ch = supabase
      .channel('explore-feed')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'listings' }, () => fetchAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'libraries' }, () => fetchAll())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [fetchAll]);

  // Pull-to-refresh
  const onRefresh = useCallback(async () => { await fetchAll(); }, [fetchAll]);
  const { isRefreshing, pullDistance } = usePullToRefresh(onRefresh);

  // Poster handle lookup (only for listings)
  const PosterHandle = ({ userId }: { userId: string }) => {
    const { data } = useQuery({
      queryKey: ['listing-poster', userId],
      queryFn: async (): Promise<ProfileMini | null> => {
        const { data } = await supabase.from('profiles').select('user_id, username, display_name').eq('user_id', userId).maybeSingle();
        return (data as any) || null;
      },
      enabled: !!userId,
      staleTime: 5 * 60_000,
    });
    return <UsernameLabel username={data?.username} fallback={data?.display_name} className="mt-0.5" />;
  };

  // Refresh poster cache when own profile updates (e.g., new username) so others see fresh handle
  useEffect(() => {
    queryClient.invalidateQueries({ queryKey: ['listing-poster'] });
  }, [items.length, queryClient]);

  const goToDetail = (it: FeedItem) => {
    if (it.kind === 'listing') navigate(`/student/listings/${it.id}`);
    else if (it.kind === 'library') navigate(`/student/library/${it.id}`);
    else if (it.kind === 'hostel') navigate(`/student/listings?hostel=${it.id}`);
    else if (it.kind === 'pg') navigate(`/student/listings?pg=${it.id}`);
  };

  // Active chips (above grid)
  const activeChips: { key: string; label: string; onClear: () => void }[] = [];
  if (city) activeChips.push({ key: 'city', label: `City: ${city}`, onClear: () => setCity('') });
  if (pinCode) activeChips.push({ key: 'pin', label: `Pin: ${pinCode}`, onClear: () => setPinCode('') });
  if (areaQ) activeChips.push({ key: 'area', label: `Area: ${areaQ}`, onClear: () => setAreaQ('') });
  if (priceRange[0] > 0 || priceRange[1] < 10000) activeChips.push({ key: 'price', label: `₹${priceRange[0]}–₹${priceRange[1]}`, onClear: () => setPriceRange([0, 10000]) });
  if (verifiedOnly) activeChips.push({ key: 'verified', label: '⭐ Verified', onClear: () => setVerifiedOnly(false) });
  if (hasPhotoOnly) activeChips.push({ key: 'photo', label: '📷 Has photo', onClear: () => setHasPhotoOnly(false) });
  if (postedWithin !== 'any') activeChips.push({ key: 'posted', label: POSTED_WITHIN_OPTIONS.find(o => o.key === postedWithin)!.label, onClear: () => setPostedWithin('any') });
  if (sortBy !== 'newest') activeChips.push({ key: 'sort', label: SORT_OPTIONS.find(o => o.key === sortBy)!.label, onClear: () => setSortBy('newest') });

  const clearAll = () => {
    setCity(''); setPinCode(''); setAreaQ(''); setPriceRange([0, 10000]);
    setVerifiedOnly(false); setHasPhotoOnly(false); setPostedWithin('any'); setSortBy('newest');
  };

  const inner = (
    <>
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

          {/* Marketplace mode picker */}
          <div className="grid grid-cols-3 gap-1.5 mb-3 p-1 bg-muted rounded-2xl">
            {MARKET_MODES.map(m => (
              <button
                key={m.key}
                onClick={() => setMarketMode(m.key)}
                className={`px-2 py-2 rounded-xl text-xs font-semibold transition-all ${
                  marketMode === m.key ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <div>{m.label}</div>
                <div className="text-[9px] font-normal opacity-70">{m.hint}</div>
              </button>
            ))}
          </div>

          {/* Search + filters trigger */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search books, rooms, libraries…"
                value={query}
                onChange={e => setQuery(e.target.value)}
                className="pl-10 h-11 rounded-2xl text-sm"
              />
            </div>
            <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="h-11 w-11 rounded-2xl relative">
                  <SlidersHorizontal className="w-4 h-4" />
                  {activeChips.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-accent text-accent-foreground text-[9px] font-bold flex items-center justify-center">
                      {activeChips.length}
                    </span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" className="rounded-t-3xl max-h-[85vh] overflow-y-auto">
                <SheetHeader>
                  <SheetTitle>Filters</SheetTitle>
                </SheetHeader>
                <div className="space-y-5 py-4">
                  <div>
                    <Label className="text-xs">City</Label>
                    <Input value={city} onChange={e => setCity(e.target.value)} placeholder="e.g. Patna" className="mt-1 h-10" />
                  </div>
                  <div>
                    <Label className="text-xs">Pin code</Label>
                    <Input value={pinCode} onChange={e => setPinCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" maxLength={6} placeholder="e.g. 800001" className="mt-1 h-10" />
                  </div>
                  <div>
                    <Label className="text-xs">Mohalla / Area</Label>
                    <Input value={areaQ} onChange={e => setAreaQ(e.target.value)} placeholder="e.g. Boring Road" className="mt-1 h-10" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Label className="text-xs">Price range</Label>
                      <span className="text-xs font-medium text-foreground">₹{priceRange[0]} – ₹{priceRange[1]}</span>
                    </div>
                    <Slider
                      value={priceRange}
                      onValueChange={(v) => setPriceRange([v[0], v[1]] as [number, number])}
                      min={0}
                      max={10000}
                      step={100}
                    />
                  </div>
                  <div>
                    <Label className="text-xs mb-2 block">Sort by</Label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {SORT_OPTIONS.map(s => (
                        <button
                          key={s.key}
                          onClick={() => setSortBy(s.key)}
                          className={`px-2 py-2 rounded-lg text-[11px] font-medium border-2 transition ${
                            sortBy === s.key ? 'border-accent bg-accent/10 text-accent' : 'border-border text-muted-foreground'
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs mb-2 block">Posted within</Label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {POSTED_WITHIN_OPTIONS.map(o => (
                        <button
                          key={o.key}
                          onClick={() => setPostedWithin(o.key)}
                          className={`px-2 py-2 rounded-lg text-[11px] font-medium border-2 transition ${
                            postedWithin === o.key ? 'border-accent bg-accent/10 text-accent' : 'border-border text-muted-foreground'
                          }`}
                        >
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                    <div className="flex items-center gap-2">
                      <Star className="w-4 h-4 text-amber-500" />
                      <Label htmlFor="verified-only" className="text-sm">Verified only</Label>
                    </div>
                    <Switch id="verified-only" checked={verifiedOnly} onCheckedChange={setVerifiedOnly} />
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                    <div className="flex items-center gap-2">
                      <Camera className="w-4 h-4 text-accent" />
                      <Label htmlFor="photo-only" className="text-sm">Has photo only</Label>
                    </div>
                    <Switch id="photo-only" checked={hasPhotoOnly} onCheckedChange={setHasPhotoOnly} />
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Button variant="outline" className="flex-1" onClick={clearAll}>Clear all</Button>
                    <Button className="flex-1" onClick={() => setFilterOpen(false)}>Show {items.length} results</Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>

          {/* Category chips */}
          <div className="flex gap-2 overflow-x-auto pt-3 pb-1 no-scrollbar">
            {CATEGORY_FILTERS.map(f => (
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

      {/* Active filter chips */}
      {activeChips.length > 0 && (
        <div className="max-w-5xl mx-auto px-4 pt-3 lg:px-0">
          <div className="flex gap-2 flex-wrap items-center">
            {activeChips.map(c => (
              <Badge key={c.key} variant="secondary" className="text-xs gap-1 pr-1">
                {c.label}
                <button onClick={c.onClear} className="ml-1 rounded-full hover:bg-background p-0.5">
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            ))}
            <button onClick={clearAll} className="text-[11px] text-destructive font-medium ml-1">Clear all</button>
          </div>
        </div>
      )}

      {/* Grid */}
      <div className="max-w-5xl mx-auto px-3 py-4 lg:px-0">
        {items.length === 0 && !loading ? (
          <div className="text-center py-20">
            <div className="text-5xl mb-3">🛒</div>
            <p className="text-sm text-foreground font-semibold">Nothing matches your filters</p>
            <p className="text-xs text-muted-foreground mt-1 mb-4">Try clearing filters or be the first to post 🚀</p>
            <div className="flex gap-2 justify-center">
              {activeChips.length > 0 && <Button variant="outline" onClick={clearAll}>Clear filters</Button>}
              <Button onClick={() => navigate('/student/create-listing')} className="gap-1">
                <Plus className="w-4 h-4" /> Post a listing
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {items.map((it, i) => {
              const hasPrivacy = it.hide_address || it.hide_contact;
              const underReview = it.flagged && it.approval_status === 'pending';
              const badge = KIND_BADGE[it.kind];
              return (
                <motion.button
                  key={`${it.kind}-${it.id}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.015, 0.3) }}
                  onClick={() => goToDetail(it)}
                  className="text-left rounded-2xl bg-card border border-border overflow-hidden hover:shadow-lg transition-shadow"
                >
                  <div className="aspect-square bg-muted relative">
                    {it.image ? (
                      <img src={it.image} alt={it.title} className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl">{badge.emoji}</div>
                    )}
                    {/* Type badge */}
                    <Badge variant="secondary" className="absolute top-2 left-2 text-[9px] px-1.5 py-0.5 bg-background/90 backdrop-blur gap-0.5">
                      {badge.emoji} {badge.label}
                    </Badge>
                    {it.price !== null && Number(it.price) === 0 && (
                      <Badge className="absolute bottom-2 left-2 bg-emerald-600 text-white text-[10px] border-0">FREE</Badge>
                    )}
                    {it.is_verified && (
                      <Badge className="absolute top-2 right-2 bg-accent text-accent-foreground text-[9px] gap-0.5 px-1.5 py-0.5">
                        <Star className="w-2.5 h-2.5 fill-current" /> Verified
                      </Badge>
                    )}
                    {hasPrivacy && !it.is_verified && (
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
                    <p className="text-sm font-semibold text-foreground line-clamp-2 leading-tight min-h-[2.5rem]">{it.title}</p>
                    {it.user_id && <PosterHandle userId={it.user_id} />}
                    {(it.price !== null && it.price !== undefined && Number(it.price) > 0) && (
                      <p className="text-sm font-bold text-accent mt-1">₹{it.price}{it.kind !== 'listing' ? '/mo' : ''}</p>
                    )}
                    {(it.area || it.city) && (
                      <p className="text-[10px] text-muted-foreground mt-0.5 truncate">📍 {[it.area, it.city].filter(Boolean).join(', ')}</p>
                    )}
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
        {loading && (
          <div className="text-center py-6 text-xs text-muted-foreground">Loading…</div>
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
