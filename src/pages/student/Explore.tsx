import GoogleNearby from '@/components/explore/GoogleNearby';
import { useFilledCoords } from '@/lib/geocode';
import LandingFaq from '@/components/landing/LandingFaq';
const exploreFaqs = [
  { q: 'Nearest PG ya library kaise dhoondhun?', a: 'Search mein apna area ya pin code likho, phir map par pins dekho.' },
  { q: 'Owner se baat kaise karun?', a: 'Listing kholo aur Chat dabao — aapka number private rehta hai.' },
  { q: 'Book kaise bechun?', a: 'Home par Sell dabao, photo aur price daalo.' },
];
import { useEffect, useState, useCallback, useMemo } from 'react';
import { useWebMCP } from 'use-webmcp-tool';
import { runWebMCPTool } from '@/lib/webmcp-telemetry';
import { useNavigate, useSearchParams } from '@/lib/router-compat';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus, Lock, Star, List, Map as MapIcon, X, MessageCircle, User as UserIcon, MapPin, LayoutGrid, Library, BedDouble, Building2, BookOpen, Home, GraduationCap, Wrench, Handshake, Users, Gift, Wallet, ShoppingBag, SearchX, ChevronRight, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import StudentBottomNav from '@/components/StudentBottomNav';
import StudentDesktopShell from '@/components/student/StudentDesktopShell';
import UsernameLabel from '@/components/UsernameLabel';
import MarketplaceSearchBar, { DEFAULT_FILTERS, type MarketplaceFilters } from '@/components/MarketplaceSearchBar';
import NaviAssistant from '@/components/student/NaviAssistant';
import { motion } from 'framer-motion';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { useScrollRestoration } from '@/hooks/useScrollRestoration';
import { useAuth } from '@/contexts/AuthContext';
import LazyImage from '@/components/LazyImage';
import MarkerMap, { type MapMarkerItem } from '@/components/maps/MarkerMap';
import { MediaGridSkeleton } from '@/components/ContentSkeleton';
import { distanceKm, getUserCoords, requestGeolocation, type Coords } from '@/lib/geo';

// ─────────────────────────────────────────────────────────────────────────────
// Types — feed items are normalised into a single shape so the grid is uniform
// ─────────────────────────────────────────────────────────────────────────────
type FeedKind = 'listing' | 'library' | 'hostel' | 'pg' | 'people';

interface FeedItem {
  id: string;
  kind: FeedKind;
  title: string;
  description?: string | null;
  subType?: string | null;          // listing.type, library.business_type, etc.
  price: number | null;
  city: string | null;
  area: string | null;
  pin_code: string | null;
  image: string | null;
  user_id?: string | null;          // for listings (poster) or people (the user)
  username?: string | null;          // for people
  hide_address?: boolean;
  hide_contact?: boolean;
  approval_status?: string;
  flagged?: boolean;
  is_verified?: boolean;
  created_at: string;
  latitude?: number | null;
  longitude?: number | null;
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
  { key: 'all', label: 'All', icon: LayoutGrid },
  { key: 'places', label: 'Places', icon: Building2 },
  { key: 'notes_books', label: 'Books', icon: BookOpen },
  { key: 'people', label: 'Friends', icon: Users },
];

const PLACE_KINDS: FeedKind[] = ['library', 'hostel', 'pg'];

const MARKET_MODES = [
  { key: 'all', label: '🛍️ All', hint: 'Everything' },
  { key: 'student', label: '🎓 Student', hint: 'Peer posts' },
  { key: 'admin', label: '🏫 Business', hint: 'Verified businesses' },
  { key: 'people', label: '👥 Friends', hint: 'Find friends' },
] as const;

const KIND_BADGE: Record<FeedKind, { icon: LucideIcon; label: string }> = {
  listing: { icon: ShoppingBag, label: 'Listing' },
  library: { icon: Library, label: 'Library' },
  hostel:  { icon: Building2, label: 'Hostel' },
  pg:      { icon: BedDouble, label: 'PG' },
  people:  { icon: UserIcon, label: 'Friend' },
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
  const { role } = useAuth();
  const isAdmin = role === 'admin';

  const initialFilter = (() => {
    const q = searchParams.get('filter') || searchParams.get('type');
    if (!q) return 'all';
    return ALIAS_TO_FILTER[q] || q;
  })();

  // Top-level state
  const [filter, setFilter] = useState(initialFilter);
  const [naviOpen, setNaviOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [searchActive, setSearchActive] = useState(false);
  const [selectedMapId, setSelectedMapId] = useState<string | null>(null);
  const [userCoords, setUserCoords] = useState<Coords | null>(getUserCoords());

  // All search/filter state lives in one object now (managed by MarketplaceSearchBar)
  const [filters, setFilters] = useState<MarketplaceFilters>({
    ...DEFAULT_FILTERS,
    query: searchParams.get('q') || '',
  });
  const debounced = filters.query;
  const city = filters.city;
  const pinCode = filters.pinCode;
  const areaQ = filters.area;
  const priceRange = filters.priceRange;
  const posterType = filters.posterType;
  const verifiedOnly = filters.verifiedOnly;
  const hasPhotoOnly = filters.hasPhotoOnly;
  const postedWithin = filters.postedWithin;
  const sortBy = filters.sortBy;

  // Loading / data
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<FeedItem[]>([]);

  // Browser-agent (WebMCP) tools for this screen; they mirror what the page already shows and does.
  useWebMCP({
    name: 'list_explore_results',
    description: 'List the places and marketplace listings currently shown on the Explore page, respecting the active search and filters.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute: () => runWebMCPTool('list_explore_results', () => {
      if (loading) return 'Results are still loading.';
      const shown = items.filter((it) => it.kind !== 'people').slice(0, 30);
      if (shown.length === 0) return 'No results shown.';
      return shown
        .map((it) => `${it.id}: [${it.kind}] ${it.title}${it.price != null ? ` — ₹${it.price}` : ''}${it.city ? ` — ${it.city}` : ''}`)
        .join('\n');
    }),
  });
  useWebMCP({
    name: 'search_explore',
    description: 'Type search words into the Explore search bar to change which places and listings are shown. Pass an empty string to clear the search.',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string', description: 'Search words such as a city, area, book title or place name.' } },
      required: ['query'],
      additionalProperties: false,
    },
    execute: ({ query }: { query: string }) => runWebMCPTool('search_explore', () => {
      if (typeof query !== 'string' || query.length > 120) throw new Error('query must be text of at most 120 characters.');
      setFilters((previous) => ({ ...previous, query }));
      return query ? 'Search updated.' : 'Search cleared.';
    }),
  });
  const geoItems = useFilledCoords(items);

  // Look up admin user_ids once for the marketplace mode filter
  const { data: adminUserIds = [] } = useQuery({
    queryKey: ['admin-user-ids'],
    queryFn: async () => {
      const { data } = await supabase.from('user_roles').select('user_id').eq('role', 'admin');
      return (data || []).map((r: any) => r.user_id) as string[];
    },
    staleTime: 10 * 60_000,
  });

  // (debouncing handled inside MarketplaceSearchBar)

  // Decide which entity types to fetch given current category filter
  const entityToggles = useMemo(() => {
    // Listings cover all the type-keyed categories (notes_books, room_rent, etc.)
    // and also free / under500 which apply to listings only.
    const listingTypes: string[] = [];
    let fetchListings = true;
    let fetchLibraries = true;
    let fetchHostels = true;
    let fetchPgs = true;
    let fetchPeople = false;

    switch (filter) {
      case 'all':
        break;
      case 'people':
        fetchListings = false; fetchLibraries = false; fetchHostels = false; fetchPgs = false;
        fetchPeople = true; break;
      case 'places':
        fetchListings = false; break;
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
    if (posterType === 'student') {
      fetchLibraries = false; fetchHostels = false; fetchPgs = false;
    }
    if (posterType === 'people') {
      fetchListings = false; fetchLibraries = false; fetchHostels = false; fetchPgs = false;
      fetchPeople = true;
    }
    return { fetchListings, fetchLibraries, fetchHostels, fetchPgs, fetchPeople, listingTypes };
  }, [filter, posterType]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const sinceISO = (() => {
      const opt = POSTED_WITHIN_OPTIONS.find(o => o.key === postedWithin);
      if (!opt?.days) return null;
      return new Date(Date.now() - opt.days * 86400_000).toISOString();
    })();

    const { fetchListings, fetchLibraries, fetchHostels, fetchPgs, fetchPeople, listingTypes } = entityToggles;
    const out: FeedItem[] = [];

    // ── People (suggested users) ────────────────────────────────────────────
    if (fetchPeople) {
      let pq = supabase
        .from('profiles_public')
        .select('user_id, display_name, username, avatar_url, city, pin_code, bio, study_sessions, created_at')
        .not('display_name', 'is', null) as any;
      if (debounced) pq = pq.or(`display_name.ilike.%${debounced}%,username.ilike.%${debounced}%,city.ilike.%${debounced}%,bio.ilike.%${debounced}%`);
      if (city) pq = pq.ilike('city', `%${city}%`);
      if (pinCode) pq = pq.ilike('pin_code', `%${pinCode}%`);
      pq = pq.order('study_sessions', { ascending: false }).limit(60);
      const { data } = await pq;
      for (const r of (data || []) as any[]) {
        out.push({
          id: r.user_id,
          kind: 'people',
          title: r.display_name || r.username || 'Student',
          description: r.bio,
          subType: r.username ? `@${r.username}` : null,
          price: null,
          city: r.city,
          area: null,
          pin_code: r.pin_code,
          image: r.avatar_url,
          user_id: r.user_id,
          username: r.username,
          created_at: r.created_at,
        });
      }
    }

    // ── Listings ────────────────────────────────────────────────────────────
    if (fetchListings) {
      let q = supabase
        .from('listings')
        .select('id, title, type, description, price, city, area, pin_code, image_url, image_urls, user_id, hide_address, hide_contact, approval_status, flagged, sold_at, created_at, latitude, longitude')
        .neq('approval_status', 'rejected')
        .is('sold_at', null) as any;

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
      if (posterType === 'student' && adminUserIds.length) {
        rows = rows.filter(r => !adminUserIds.includes(r.user_id));
      } else if (posterType === 'admin' && adminUserIds.length) {
        rows = rows.filter(r => adminUserIds.includes(r.user_id));
      }


      for (const r of rows) {
        const photo = (r.image_urls && r.image_urls[0]) || r.image_url || null;
        if (hasPhotoOnly && !photo) continue;
        out.push({
          id: r.id,
          kind: 'listing',
          title: r.title,
          description: r.description,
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
          latitude: r.latitude ?? null,
          longitude: r.longitude ?? null,
        });
      }
    }

    // ── Libraries (incl. coaching) ──────────────────────────────────────────
    if (fetchLibraries) {
      let q = supabase
        .from('libraries')
        .select('id, name, business_type, monthly_rate, hourly_rate, city, area, pin_code, address, images, is_verified, approval_status, created_at, latitude, longitude')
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
          latitude: r.latitude ?? null,
          longitude: r.longitude ?? null,
        });
      }
    }

    // ── Hostels ─────────────────────────────────────────────────────────────
    if (fetchHostels) {
      let q = supabase
        .from('hostels')
        .select('id, name, city, address, rent, images, created_at, latitude, longitude')
        .eq('is_active', true) as any;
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
          latitude: r.latitude ?? null,
          longitude: r.longitude ?? null,
        });
      }
    }

    // ── PGs ─────────────────────────────────────────────────────────────────
    if (fetchPgs) {
      let q = supabase
        .from('pgs')
        .select('id, name, city, address, rent, images, created_at, latitude, longitude')
        .eq('is_active', true) as any;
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
          latitude: r.latitude ?? null,
          longitude: r.longitude ?? null,
        });
      }
    }

    // ── Sort merged feed ────────────────────────────────────────────────────
    // "newest" is really a light relevance score: recency + verified + photo +
    // same-pincode boost, so good listings surface above stale text-only posts.
    const now = Date.now();
    const score = (it: FeedItem) => {
      const ageDays = Math.max(0, (now - new Date(it.created_at).getTime()) / 86_400_000);
      let s = 100 / (1 + ageDays);             // recency, decays smoothly
      if (it.is_verified) s += 30;
      if (it.image) s += 18;
      if (it.description) s += 4;
      if (pinCode && it.pin_code === pinCode) s += 25;
      if (city && it.city && it.city.toLowerCase() === city.toLowerCase()) s += 10;
      if (it.approval_status === 'pending' || it.flagged) s -= 40;
      return s;
    };
    out.sort((a, b) => {
      if (sortBy === 'price_asc') return (a.price ?? Infinity) - (b.price ?? Infinity);
      if (sortBy === 'price_desc') return (b.price ?? -Infinity) - (a.price ?? -Infinity);
      return score(b) - score(a);
    });


    setItems(out);
    setLoading(false);
  }, [debounced, entityToggles, city, pinCode, areaQ, priceRange, verifiedOnly, hasPhotoOnly, postedWithin, sortBy, posterType, adminUserIds, filter]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Real-time subscriptions on listings + libraries + profiles — refresh feed quietly
  useEffect(() => {
    const ch = supabase
      .channel('explore-feed')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'listings' }, () => fetchAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'libraries' }, () => fetchAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => fetchAll())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [fetchAll]);

  // Pull-to-refresh
  const onRefresh = useCallback(async () => { await fetchAll(); }, [fetchAll]);
  const { isRefreshing, pullDistance } = usePullToRefresh(onRefresh);

  // Retain scroll position when returning from a detail page
  useScrollRestoration('explore', !loading && items.length > 0);

  // Poster handle lookup (only for listings)
  const PosterHandle = ({ userId }: { userId: string }) => {
    const { data } = useQuery({
      queryKey: ['listing-poster', userId],
      queryFn: async (): Promise<ProfileMini | null> => {
        const { data } = await supabase.from('profiles_public').select('user_id, username, display_name').eq('user_id', userId).maybeSingle();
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
    else if (it.kind === 'hostel') navigate(`/student/place/hostel/${it.id}`);
    else if (it.kind === 'pg') navigate(`/student/place/pg/${it.id}`);
    else if (it.kind === 'people') {
      if (it.username) navigate(`/u/${it.username}`);
      else if (it.user_id) navigate(`/student/chat-hub?to=${it.user_id}`);
    }
  };

  // Active filter count for the badge dot is computed inside MarketplaceSearchBar
  const activeFilterCount =
    (city ? 1 : 0) + (pinCode ? 1 : 0) + (areaQ ? 1 : 0) +
    (priceRange[0] > 0 || priceRange[1] < 10000 ? 1 : 0) +
    (verifiedOnly ? 1 : 0) + (hasPhotoOnly ? 1 : 0) +
    (postedWithin !== 'any' ? 1 : 0) + (sortBy !== 'newest' ? 1 : 0);

  const inner = (
    <>
      {pullDistance > 0 && (
        <div style={{ height: pullDistance }} className="flex items-center justify-center text-xs text-muted-foreground">
          {isRefreshing ? 'Refreshing…' : pullDistance > 80 ? 'Release to refresh' : 'Pull to refresh'}
        </div>
      )}

      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm border-b border-border lg:static lg:bg-transparent">
        <div className="max-w-6xl mx-auto px-4 py-4 lg:px-0 lg:pt-0">
          {/* Pro search bar (shared) — poster type lives inside the filter sheet now */}
          <MarketplaceSearchBar
            value={filters}
            onChange={(next) => {
              // "People" mode now stays on Explore and renders people inline
              if (next.posterType === 'people' && filters.posterType !== 'people') {
                setFilter('people');
              }
              setFilters(next);
            }}
            persistKey="explore-filters"
            placeholder="Search books, rooms, libraries, friends…"
            resultCount={items.length}
            onAskNaina={() => setNaviOpen(true)}
            revealOnFocus
            onFocus={() => setSearchActive(true)}
          />


          {(searchActive || filter !== 'all' || !!filters.query) && <div className="flex gap-2 overflow-x-auto overscroll-x-contain scroll-smooth motion-reduce:scroll-auto snap-x snap-proximity pt-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Explore categories" role="group">
            {CATEGORY_FILTERS.map(f => {
              const active = filter === f.key;
              return (
                <Button
                  key={f.key}
                  variant="ghost"
                  onClick={(event) => {
                    setFilter(f.key);
                    event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
                  }}
                  aria-pressed={active}
                  className={`h-10 min-w-[92px] shrink-0 snap-start rounded-full px-5 text-[14px] font-semibold whitespace-nowrap transition-colors active:scale-95 ${
                    active
                      ? 'bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground shadow-xs'
                      : 'bg-muted/70 text-foreground/80 hover:text-foreground'
                  }`}
                >
                  {f.label}
                </Button>
              );
            })}
          </div>}

        </div>
      </div>

      {/* Top picks — Flipkart-style square cards + district shortcuts, right after search */}
      {viewMode === 'list' && filter !== 'people' && items.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 pt-4 lg:px-0" aria-label="Top picks">
          <div className="flex gap-2 overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Districts">
            {['Patna', 'Delhi', 'Kota', 'Prayagraj', 'Lucknow', 'Varanasi', 'Jaipur', 'Indore'].map((d) => {
              const on = filters.city.toLowerCase() === d.toLowerCase();
              return (
                <button key={d} type="button" aria-pressed={on}
                  onClick={() => setFilters({ ...filters, city: on ? '' : d })}
                  className={`shrink-0 rounded-2xl border px-4 py-2.5 text-left transition-colors active:scale-95 ${on ? 'border-primary bg-primary text-primary-foreground' : 'border-border/60 bg-card text-foreground'}`}>
                  <MapPin className={`mb-1 h-4 w-4 ${on ? 'text-primary-foreground' : 'text-primary'}`} />
                  <span className="block text-[13px] font-semibold">{d}</span>
                </button>
              );
            })}
          </div>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-[17px] font-bold text-foreground">Top picks for you</h2>
            <button type="button" onClick={() => document.getElementById('explore-all-results')?.scrollIntoView({ behavior: 'smooth' })}
              className="inline-flex items-center gap-0.5 text-[13px] font-semibold text-primary">View all <ChevronRight className="h-4 w-4" /></button>
          </div>
          <div className="flex gap-3 overflow-x-auto snap-x pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {items.filter((it) => it.kind !== 'people').slice(0, 10).map((it) => {
              const b = KIND_BADGE[it.kind];
              return (
                <button key={`pick-${it.kind}-${it.id}`} type="button" onClick={() => goToDetail(it)}
                  className="w-[150px] shrink-0 snap-start overflow-hidden rounded-2xl border border-border/50 bg-card text-left shadow-xs active:scale-[0.98] md:w-[180px]">
                  <div className="relative aspect-square bg-muted">
                    {it.image ? (
                      <LazyImage src={it.image} alt={it.title} className="h-full w-full" imgClassName="object-cover" sizes="180px" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-accent/5"><b.icon className="h-10 w-10 text-accent/60" strokeWidth={1.5} /></div>
                    )}
                    <span className="absolute left-2 top-2 rounded-full bg-background/90 px-2 py-0.5 text-[10px] font-semibold text-foreground">{b.label}</span>
                  </div>
                  <div className="p-2.5">
                    <p className="line-clamp-1 text-[13px] font-semibold text-foreground">{it.title}</p>
                    {it.price !== null && it.price !== undefined && (
                      <p className="mt-0.5 text-[14px] font-bold text-foreground">{Number(it.price) === 0 ? 'Free' : `₹${it.price}${it.kind !== 'listing' ? '/mo' : ''}`}</p>
                    )}
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">{[it.area, it.city].filter(Boolean).join(', ') || b.label}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Map view */}
      {viewMode === 'map' && (
        <div className="max-w-5xl mx-auto px-3 py-4 lg:px-0">
          <Button variant="secondary" type="button" onClick={() => setViewMode('list')} className="mb-3 inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold active:scale-95">
            <List className="h-3.5 w-3.5" /> Back to list
          </Button>
          {(() => {
            // Color per kind/subtype:
            // red = library/coaching/pg/hostel, green = books, yellow = room rent, blue = find partner
            const colorFor = (it: FeedItem): string => {
              if (it.kind === 'library' || it.kind === 'hostel' || it.kind === 'pg') return '#ef4444';
              if (it.kind === 'listing') {
                if (it.subType === 'notes_books') return '#16a34a';
                if (it.subType === 'room_rent') return '#eab308';
                if (it.subType === 'find_partner') return '#2563eb';
              }
              return '#6366f1';
            };
            const mapItems: (MapMarkerItem & { _src: FeedItem })[] = geoItems
              .filter((it) => it.kind !== 'people' && typeof it.latitude === 'number' && typeof it.longitude === 'number' && !it.hide_address)
              .map((it) => ({ id: `${it.kind}:${it.id}`, lat: it.latitude as number, lng: it.longitude as number, title: it.title, color: colorFor(it), _src: it }));

            const requestLoc = async () => {
              try {
                const c = await requestGeolocation();
                setUserCoords(c);
                try { sessionStorage.setItem('user_coords', JSON.stringify(c)); } catch {}
              } catch { /* denied */ }
            };

            if (mapItems.length === 0) {
              const totalCount = items.filter((it) => it.kind !== 'people').length;
              const hiddenCount = items.filter((it) => it.kind !== 'people' && it.hide_address).length;
              const noCoordCount = totalCount - mapItems.length - hiddenCount;
              return (
                <div className="rounded-2xl border border-dashed border-border p-8 text-center">
                  <MapIcon className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm font-semibold text-foreground">No mapped results yet</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {totalCount > 0
                      ? `${totalCount} ${totalCount === 1 ? 'result is' : 'results are'} available in List view — ${noCoordCount > 0 ? `${noCoordCount} haven't pinned a location yet` : 'but none opted in to share location'}.`
                      : 'Try clearing filters to widen your search.'}
                  </p>
                  <div className="flex gap-2 justify-center mt-4">
                    <Button size="sm" variant="default" onClick={() => setViewMode('list')} className="gap-1.5">
                      <List className="w-3.5 h-3.5" /> Switch to List ({totalCount})
                    </Button>
                    {activeFilterCount > 0 && (
                      <Button size="sm" variant="outline" onClick={() => setFilters({ ...DEFAULT_FILTERS })}>
                        Clear filters
                      </Button>
                    )}
                  </div>
                </div>
              );
            }


            const selected = selectedMapId ? items.find((it) => `${it.kind}:${it.id}` === selectedMapId) : null;
            const selectedDist = selected && userCoords && typeof selected.latitude === 'number' && typeof selected.longitude === 'number'
              ? distanceKm(userCoords, { lat: selected.latitude, lng: selected.longitude })
              : null;
            return (
              <>
                {/* Legend */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground mb-2">
                  <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-red-500"/> Library / PG / Hostel</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-green-600"/> Books</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-yellow-500"/> Rooms</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-blue-600"/> Find Partner</span>
                  {!userCoords && (
                    <button onClick={requestLoc} className="ml-auto text-accent font-semibold underline">📍 Show my location</button>
                  )}
                  {userCoords && <span className="ml-auto text-blue-600 font-semibold">📍 Your location active</span>}
                </div>
                <div className="relative">
                  <MarkerMap markers={mapItems} onMarkerClick={setSelectedMapId} height={520} userLocation={userCoords} selectedId={selectedMapId} />
                  {selected && (
                    <motion.button
                      initial={{ y: 40, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      onClick={() => goToDetail(selected)}
                      className="absolute left-3 right-3 bottom-3 bg-card border border-border rounded-2xl shadow-xl p-3 flex items-center gap-3 text-left"
                    >
                      <div className="w-14 h-14 rounded-xl bg-muted overflow-hidden shrink-0 flex items-center justify-center text-2xl">
                        {selected.image ? <LazyImage src={selected.image} alt={selected.title} className="w-full h-full" /> : (() => { const I = KIND_BADGE[selected.kind].icon; return <I className="w-6 h-6 text-accent" />; })()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{KIND_BADGE[selected.kind].label}</p>
                        <p className="text-sm font-semibold text-foreground truncate">{selected.title}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          {selected.price !== null && selected.price !== undefined && (
                            <p className="text-xs font-bold text-accent">{Number(selected.price) === 0 ? 'Free 🎁' : `₹${selected.price}${selected.kind !== 'listing' ? '/mo' : ''}`}</p>
                          )}
                          {selectedDist !== null && (
                            <p className="text-[10px] text-blue-600 font-semibold">📍 {selectedDist < 1 ? `${Math.round(selectedDist * 1000)} m` : `${selectedDist.toFixed(1)} km`} away</p>
                          )}
                        </div>
                      </div>
                      <span
                        onClick={(e) => { e.stopPropagation(); setSelectedMapId(null); }}
                        className="p-1.5 rounded-full hover:bg-muted text-muted-foreground"
                        aria-label="Close"
                      ><X className="w-4 h-4" /></span>
                    </motion.button>
                  )}
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* Grid (list view) */}
      {viewMode === 'list' && (
        <div id="explore-all-results" className="max-w-6xl mx-auto px-4 py-5 lg:px-0 scroll-mt-24">

          {filter !== 'people' && (
            <div className="relative mb-4 overflow-hidden rounded-2xl border border-border/50">
              <Button
                variant="secondary"
                type="button"
                onClick={() => setViewMode('map')}
                className="absolute right-3 top-3 z-10 h-9 gap-1.5 rounded-full bg-background/95 px-3 text-[12px] font-semibold text-foreground shadow-md backdrop-blur-sm hover:bg-background"
              ><MapIcon className="h-3.5 w-3.5 text-primary" /> Explore with map</Button>
              <MarkerMap
                markers={geoItems
                  .filter((it) => it.kind !== 'people' && typeof it.latitude === 'number' && typeof it.longitude === 'number' && !it.hide_address)
                  .map((it) => ({ id: `${it.kind}:${it.id}`, lat: it.latitude as number, lng: it.longitude as number, title: it.title }))}
                height={240}
                userLocation={userCoords}
                onMarkerClick={(id) => { const it = items.find((x) => `${x.kind}:${x.id}` === id); if (it) goToDetail(it); }}
              />
            </div>
          )}

        {filter !== 'people' && <GoogleNearby area={filters.query || ''} />}
        {loading && items.length === 0 ? (
          <MediaGridSkeleton count={8} />
        ) : items.length === 0 && !loading ? (
          <div className="text-center py-20">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10"><SearchX className="h-8 w-8 text-accent" strokeWidth={1.6} /></div>
            <p className="text-base text-foreground font-semibold">Kuch nahi mila</p>
            <p className="text-[13px] text-muted-foreground mt-1 mb-5">Filters hatakar dekhein ya pehli post aap karein</p>
            <div className="flex gap-2 justify-center">
              {activeFilterCount > 0 && <Button variant="outline" onClick={() => setFilters({ ...DEFAULT_FILTERS })}>Clear filters</Button>}
              <Button onClick={() => navigate('/student/create-listing')} className="gap-1">
                <Plus className="w-4 h-4" /> Post a listing
              </Button>
            </div>
          </div>
        ) : (
          <>
          <div className={filter === 'people' ? 'grid grid-cols-2 md:grid-cols-3 gap-x-3 gap-y-6 md:gap-x-5 md:gap-y-7' : 'flex flex-col divide-y divide-border/60 rounded-3xl bg-card border border-border/50 px-3 md:grid md:grid-cols-2 md:divide-y-0 md:gap-x-6'}>
            {items.map((it, i) => {
              const hasPrivacy = it.hide_address || it.hide_contact;
              const underReview = it.flagged && it.approval_status === 'pending';
              const badge = KIND_BADGE[it.kind];

              // Distinct card for People
              if (it.kind === 'people') {
                return (
                  <motion.div
                    key={`${it.kind}-${it.id}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.015, 0.3) }}
                    className="text-left rounded-lg bg-card border border-border overflow-hidden hover:shadow-md transition-shadow flex flex-col"
                  >
                    <button onClick={() => goToDetail(it)} className="aspect-square bg-gradient-to-br from-accent/10 to-accent/5 flex items-center justify-center">
                      {it.image ? (
                        <LazyImage src={it.image} alt={it.title} className="w-full h-full" imgClassName="object-cover" />
                      ) : (
                        <div className="w-20 h-20 rounded-full bg-accent/20 flex items-center justify-center">
                          <UserIcon className="w-10 h-10 text-accent" />
                        </div>
                      )}
                    </button>
                    <div className="p-2.5 flex-1 flex flex-col">
                      <p className="text-sm font-semibold text-foreground line-clamp-1">{it.title}</p>
                      {it.subType && <p className="text-[11px] text-accent truncate">{it.subType}</p>}
                      {it.description && (
                        <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5 leading-snug">{it.description}</p>
                      )}
                      {it.city && <p className="text-[10px] text-muted-foreground mt-0.5 truncate">📍 {it.city}</p>}
                      <Button
                        size="sm"
                        className="h-7 text-[11px] mt-2 gap-1"
                        onClick={(e) => { e.stopPropagation(); if (it.user_id) navigate(`/student/chat-hub?to=${it.user_id}`); }}
                      >
                        <MessageCircle className="w-3 h-3" /> Chat
                      </Button>
                    </div>
                  </motion.div>
                );
              }

              const dist = userCoords && typeof it.latitude === 'number' && typeof it.longitude === 'number'
                ? distanceKm(userCoords, { lat: it.latitude, lng: it.longitude }) : null;
              const placeText = [it.area, it.city].filter(Boolean).join(', ');
              return (
                <motion.button
                  key={`${it.kind}-${it.id}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.015, 0.3) }}
                  onClick={() => goToDetail(it)}
                  whileTap={{ scale: 0.98 }}
                  className="flex w-full items-center gap-3 py-3 text-left"
                >
                  <div className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-2xl bg-muted">
                    {it.image ? (
                      <LazyImage src={it.image} alt={it.title} className="h-full w-full" imgClassName="object-cover" sizes="72px" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-accent/5"><badge.icon className="h-7 w-7 text-accent/60" strokeWidth={1.5} /></div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1 text-[15px] font-semibold leading-snug text-foreground">
                      <span className="truncate">{it.title}</span>
                      {it.is_verified && <Star className="h-3.5 w-3.5 shrink-0 fill-primary text-primary" aria-label="Verified" />}
                      {hasPrivacy && !it.is_verified && <Lock className="h-3 w-3 shrink-0 text-muted-foreground" aria-label="Private" />}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-[12px] text-muted-foreground">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{[dist !== null ? (dist < 1 ? `${Math.round(dist * 1000)} m` : `${dist.toFixed(1)} km`) : null, placeText].filter(Boolean).join(' • ') || badge.label}</span>
                    </p>
                    <span className="mt-1.5 inline-block rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {underReview ? 'Under review' : badge.label}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {it.price !== null && it.price !== undefined ? (
                      <p className="text-[15px] font-bold text-success">
                        {Number(it.price) === 0 ? 'Free' : `₹${Number(it.price).toLocaleString('en-IN')}`}
                      </p>
                    ) : null}
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </motion.button>
              );
            })}
          </div>
          </>
        )}
        {loading && items.length > 0 && (
          <div className="mt-4"><MediaGridSkeleton count={4} /></div>
        )}
      </div>
      )}
    </>
  );

  if (isAdmin) {
    // Admins see Discover as a clean overlay — only the heading + back button, no student bottom nav.
    return (
      <div className="min-h-screen bg-background">
        {inner}
        <NaviAssistant open={naviOpen} onClose={() => setNaviOpen(false)} />
      </div>
    );
  }

  return (
    <StudentDesktopShell wide>
      <div className="min-h-screen bg-background pb-24 lg:pb-0 lg:min-h-0">
        {inner}
        <LandingFaq items={exploreFaqs} title="Explore se jude sawaal" />
        <StudentBottomNav />
      </div>
      <NaviAssistant open={naviOpen} onClose={() => setNaviOpen(false)} />
    </StudentDesktopShell>
  );

};

export default Explore;
