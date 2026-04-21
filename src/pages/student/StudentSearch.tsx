import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Search, MapPin, Clock, IndianRupee, ArrowLeft, Filter, X, SlidersHorizontal, Phone, Tag, MessageCircle, Star, ChevronRight } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import StudentBottomNav from '@/components/StudentBottomNav';
import StudentDesktopShell from '@/components/student/StudentDesktopShell';
import FloatingChatButton from '@/components/FloatingChatButton';
import CoachMark from '@/components/CoachMark';
import UsernameLabel from '@/components/UsernameLabel';
import { motion } from 'framer-motion';
import LazyImage from '@/components/LazyImage';
import { User } from 'lucide-react';

interface Library { id: string; name: string; address: string | null; total_seats: number; monthly_rate: number | null; hourly_rate: number | null; opening_time: string | null; closing_time: string | null; pricing_model: string; images?: string[] | null; is_verified?: boolean; }
interface Hostel { id: string; name: string; address: string | null; city: string | null; rent: number | null; amenities: string[]; images?: string[] | null; }
interface PG { id: string; name: string; address: string | null; city: string | null; rent: number | null; amenities: string[]; images?: string[] | null; }
interface Listing { id: string; title: string; type: string; description: string | null; price: number | null; city: string | null; area: string | null; access_code: string; image_url?: string | null; tags?: string[]; user_id: string; contact?: string | null; address?: string | null; google_review_link?: string | null; pin_code?: string | null; }

const typeOptions = [
  { key: 'all', label: '🏪 All' },
  { key: 'people', label: '👥 People' },
  { key: 'library', label: '📖 Libraries' },
  { key: 'hostel', label: '🏨 Hostels' },
  { key: 'pg', label: '🏠 PG' },
  { key: 'school', label: '🏫 School' },
  { key: 'listings', label: '🔧 Services' },
  { key: 'notes', label: '📝 Notes' },
  { key: 'find_partner', label: '🤝 Partner' },
];

const StarRating = ({ libraryId }: { libraryId: string }) => {
  const { data: avg } = useQuery({
    queryKey: ['lib-rating', libraryId],
    queryFn: async () => {
      const { data } = await supabase.from('reviews').select('rating').eq('library_id', libraryId);
      if (!data || data.length === 0) return null;
      return (data.reduce((s, r) => s + r.rating, 0) / data.length).toFixed(1);
    },
    staleTime: 60000,
  });
  if (!avg) return null;
  return (
    <div className="flex items-center gap-0.5 text-xs text-yellow-600">
      <Star className="w-3 h-3 fill-yellow-500 text-yellow-500" />
      <span className="font-medium">{avg}</span>
    </div>
  );
};

// Tiny @handle shown on each listing card
const ListingPoster = ({ userId }: { userId: string }) => {
  const { data } = useQuery({
    queryKey: ['listing-poster', userId],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('username').eq('user_id', userId).maybeSingle();
      return data;
    },
    staleTime: 5 * 60_000,
    enabled: !!userId,
  });
  if (!data?.username) return null;
  return <UsernameLabel username={data.username} className="mt-0.5" />;
};

// Horizontal scroll card for marketplace feel
const HScrollSection = ({ title, onViewAll, children }: { title: string; onViewAll: () => void; children: React.ReactNode }) => (
  <div className="mb-6">
    <div className="flex items-center justify-between mb-3 px-1">
      <h2 className="text-sm font-bold text-foreground">{title}</h2>
      <button onClick={onViewAll} className="text-xs text-accent font-medium flex items-center gap-0.5">
        View All <ChevronRight className="w-3 h-3" />
      </button>
    </div>
    <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar snap-x snap-mandatory">
      {children}
    </div>
  </div>
);

const LibraryCard = ({ lib, onClick, variant = 'vertical' }: { lib: Library; onClick: () => void; variant?: 'horizontal' | 'vertical' }) => {
  const img = lib.images && lib.images.length > 0 ? lib.images[0] : null;
  
  if (variant === 'horizontal') {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        className="min-w-[200px] max-w-[200px] snap-start rounded-2xl bg-card border border-border overflow-hidden cursor-pointer hover:shadow-lg transition-shadow shrink-0"
        onClick={onClick}>
        <div className="h-28 bg-muted relative overflow-hidden">
          {img ? <img src={img} alt={lib.name} className="w-full h-full object-cover" /> : (
            <div className="w-full h-full flex items-center justify-center bg-accent/5"><span className="text-3xl">📖</span></div>
          )}
          {(lib as any).is_verified && (
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-accent/90 shadow-sm" title="Verified">
              <Star className="w-3 h-3 fill-white text-white" />
            </span>
          )}
        </div>
        <div className="p-3">
          <h3 className="font-semibold text-foreground text-sm truncate">{lib.name}</h3>
          {lib.address && <p className="text-[11px] text-muted-foreground truncate mt-0.5">{lib.address}</p>}
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs font-semibold text-accent">₹{lib.pricing_model === 'hourly' ? `${lib.hourly_rate}/hr` : `${lib.monthly_rate}/mo`}</span>
            <StarRating libraryId={lib.id} />
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl bg-card border border-border overflow-hidden cursor-pointer hover:shadow-lg transition-shadow"
      onClick={onClick}>
      <div className="h-36 bg-muted relative overflow-hidden">
        {img ? <img src={img} alt={lib.name} className="w-full h-full object-cover" /> : (
          <div className="w-full h-full flex items-center justify-center bg-accent/5"><span className="text-4xl">📖</span></div>
        )}
        {lib.is_verified && (
          <div className="absolute top-2 right-2">
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-accent/90 shadow-sm" title="Verified">
              <Star className="w-3 h-3 fill-white text-white" />
            </span>
          </div>
        )}
        <div className="absolute bottom-2 left-2">
          <Badge className="bg-background/80 text-foreground text-[10px] backdrop-blur-sm">{lib.total_seats} seats</Badge>
        </div>
      </div>
      <div className="p-3.5">
        <div className="flex items-start justify-between mb-1">
          <h3 className="font-semibold text-foreground text-sm">{lib.name}</h3>
          <StarRating libraryId={lib.id} />
        </div>
        {lib.address && <p className="text-xs text-muted-foreground flex items-center gap-1 mb-2"><MapPin className="w-3 h-3" />{lib.address}</p>}
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {lib.opening_time && lib.closing_time && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{lib.opening_time.slice(0, 5)} - {lib.closing_time.slice(0, 5)}</span>}
          <span className="font-semibold text-accent">₹{lib.pricing_model === 'hourly' ? `${lib.hourly_rate}/hr` : `${lib.monthly_rate}/mo`}</span>
        </div>
      </div>
    </motion.div>
  );
};

const StudentSearch = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  const [libraries, setLibraries] = useState<Library[]>([]);
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [pgs, setPgs] = useState<PG[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState(searchParams.get('type') || 'all');
  const [cityFilter, setCityFilter] = useState('');
  const [pinCodeFilter, setPinCodeFilter] = useState('');
  const [areaFilter, setAreaFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [postFilter, setPostFilter] = useState<string>('both');
  const [adminUserIds, setAdminUserIds] = useState<string[]>([]);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);

  // People search — Instagram-style discovery
  const { data: people = [], isLoading: peopleLoading } = useQuery({
    queryKey: ['people-search', debouncedQuery],
    queryFn: async () => {
      const q = debouncedQuery.trim().replace(/^@/, '');
      let req = supabase.from('profiles').select('user_id, display_name, avatar_url, username, city').not('username', 'is', null).limit(40);
      if (q.length >= 2) {
        req = req.or(`username.ilike.%${q}%,display_name.ilike.%${q}%,city.ilike.%${q}%`);
      }
      const { data } = await req;
      return data || [];
    },
    enabled: type === 'people',
    staleTime: 60_000,
  });

  useEffect(() => {
    supabase.from('user_roles').select('user_id').eq('role', 'admin').then(({ data }) => {
      setAdminUserIds((data || []).map((r: any) => r.user_id));
    });
  }, []);

  useEffect(() => { const timer = setTimeout(() => setDebouncedQuery(query), 300); return () => clearTimeout(timer); }, [query]);

  // Fetch all data for "all" view or specific type
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      
      const shouldFetchLibraries = type === 'all' || type === 'library';
      const shouldFetchHostels = type === 'all' || type === 'hostel';
      const shouldFetchPgs = type === 'all' || type === 'pg';
      const shouldFetchListings = type === 'all' || type === 'listings' || type === 'notes' || type === 'find_partner' || type === 'school';

      const promises: Promise<void>[] = [];

      if (shouldFetchLibraries) {
        promises.push((async () => {
          let q = supabase.from('libraries').select('id, name, address, total_seats, monthly_rate, hourly_rate, opening_time, closing_time, pricing_model, images, is_verified') as any;
          q = q.eq('business_type', 'library').eq('approval_status', 'approved');
          if (debouncedQuery) q = q.or(`name.ilike.%${debouncedQuery}%,address.ilike.%${debouncedQuery}%`);
          if (cityFilter) q = q.ilike('address', `%${cityFilter}%`);
          if (areaFilter) q = q.ilike('address', `%${areaFilter}%`);
          if (pinCodeFilter) q = q.ilike('address', `%${pinCodeFilter}%`);
          const { data } = await q.limit(20);
          setLibraries(data || []);
        })());
      } else { setLibraries([]); }

      if (shouldFetchHostels) {
        promises.push((async () => {
          let q = supabase.from('hostels').select('id, name, address, city, rent, amenities, images');
          if (debouncedQuery) q = q.or(`name.ilike.%${debouncedQuery}%,address.ilike.%${debouncedQuery}%,city.ilike.%${debouncedQuery}%`);
          if (cityFilter) q = q.ilike('city', `%${cityFilter}%`);
          const { data } = await q.limit(20);
          setHostels(data || []);
        })());
      } else { setHostels([]); }

      if (shouldFetchPgs) {
        promises.push((async () => {
          let q = supabase.from('pgs').select('id, name, address, city, rent, amenities, images');
          if (debouncedQuery) q = q.or(`name.ilike.%${debouncedQuery}%,address.ilike.%${debouncedQuery}%,city.ilike.%${debouncedQuery}%`);
          if (cityFilter) q = q.ilike('city', `%${cityFilter}%`);
          const { data } = await q.limit(20);
          setPgs(data || []);
        })());
      } else { setPgs([]); }

      if (shouldFetchListings) {
        promises.push((async () => {
          let q = supabase.from('listings').select('id, title, type, description, price, city, area, access_code, image_url, tags, user_id, contact, address, google_review_link, pin_code').eq('approval_status', 'approved') as any;
          if (type === 'notes') q = q.eq('type', 'notes_books');
          else if (type === 'find_partner') q = q.eq('type', 'find_partner');
          else if (type === 'school') q = q.eq('type', 'school');
          if (debouncedQuery) q = q.or(`title.ilike.%${debouncedQuery}%,city.ilike.%${debouncedQuery}%,area.ilike.%${debouncedQuery}%`);
          if (cityFilter) q = q.ilike('city', `%${cityFilter}%`);
          if (areaFilter) q = q.ilike('area', `%${areaFilter}%`);
          if (pinCodeFilter) q = q.ilike('pin_code', `%${pinCodeFilter}%`);
          const { data } = await q.limit(50);
          let filtered = (data as any) || [];
          if (postFilter === 'admin' && adminUserIds.length > 0) filtered = filtered.filter((l: any) => adminUserIds.includes(l.user_id));
          else if (postFilter === 'student' && adminUserIds.length > 0) filtered = filtered.filter((l: any) => !adminUserIds.includes(l.user_id));
          setListings(filtered);
        })());
      } else { setListings([]); }

      await Promise.all(promises);
      setLoading(false);
    };
    fetchData();
  }, [debouncedQuery, type, cityFilter, areaFilter, postFilter, adminUserIds, pinCodeFilter]);

  const hasActiveFilters = cityFilter || areaFilter || pinCodeFilter;
  const clearFilters = () => { setCityFilter(''); setAreaFilter(''); setPinCodeFilter(''); };

  // Marketplace "All" view
  const isAllView = type === 'all' && !debouncedQuery;

  const viewAllChips = [
    { label: '🏫 Libraries', filter: 'libraries' },
    { label: '🪑 Rooms', filter: 'rooms' },
    { label: '📚 Books / Notes', filter: 'books' },
    { label: '🎓 Tuitions', filter: 'tuitions' },
    { label: '🤝 Find Partner', filter: 'partner' },
  ];

  return (
    <StudentDesktopShell>
    <div className="min-h-screen bg-background pb-20 lg:pb-0 lg:min-h-0">
      <div className="px-4 pt-6 max-w-2xl mx-auto lg:px-0 lg:pt-0">
        {/* Quick "View all on marketplace" chip row */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-3 no-scrollbar">
          {viewAllChips.map((c) => (
            <button
              key={c.filter}
              onClick={() => navigate(`/student/explore?filter=${c.filter}`)}
              className="shrink-0 px-3 py-1.5 rounded-full text-[11px] font-medium bg-accent/10 text-accent hover:bg-accent/20 whitespace-nowrap flex items-center gap-1"
            >
              {c.label} <ChevronRight className="w-3 h-3" />
            </button>
          ))}
        </div>
        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground flex-1">Discover</h1>
          <Button size="sm" variant="default" className="gap-1 h-9" onClick={() => navigate('/student/explore')}>
            Explore <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search libraries, hostels, PGs, coaching..." value={query} onChange={(e) => setQuery(e.target.value)} className="pl-10 h-12 rounded-2xl text-sm" />
        </div>

        {/* Category tabs - horizontal scroll */}
        <div className="flex gap-2 overflow-x-auto pb-3 mb-3 no-scrollbar">
          {typeOptions.map(t => (
            <button key={t.key} onClick={() => setType(t.key)}
              className={`px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${type === t.key ? 'bg-accent text-accent-foreground shadow-sm' : 'bg-muted text-muted-foreground'}`}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Filter bar */}
        <div className="flex items-center gap-2 mb-3 flex-wrap">
          <button onClick={() => setShowFilters(!showFilters)} className={`flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg transition-colors ${showFilters ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}>
            <Filter className="w-3 h-3" /> Filters
          </button>
          {cityFilter && <Badge variant="secondary" className="text-xs gap-1">City: {cityFilter} <X className="w-3 h-3 cursor-pointer" onClick={() => setCityFilter('')} /></Badge>}
          {areaFilter && <Badge variant="secondary" className="text-xs gap-1">Area: {areaFilter} <X className="w-3 h-3 cursor-pointer" onClick={() => setAreaFilter('')} /></Badge>}
          {pinCodeFilter && <Badge variant="secondary" className="text-xs gap-1">Pin: {pinCodeFilter} <X className="w-3 h-3 cursor-pointer" onClick={() => setPinCodeFilter('')} /></Badge>}
          {hasActiveFilters && <button onClick={clearFilters} className="text-[10px] text-destructive font-medium">Clear all</button>}
          <div className="ml-auto">
            <Select value={postFilter} onValueChange={setPostFilter}>
              <SelectTrigger className="h-8 w-[120px] text-xs rounded-lg">
                <SlidersHorizontal className="w-3 h-3 mr-1" /><SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="both">All Posts</SelectItem>
                <SelectItem value="student">Student Only</SelectItem>
                <SelectItem value="admin">Admin Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Always visible filters when expanded */}
        {showFilters && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className="mb-4 p-3 rounded-xl bg-muted/30 border border-border space-y-2">
            <p className="text-xs font-semibold text-muted-foreground">🔍 Location Filters</p>
            <div className="grid grid-cols-3 gap-2">
              <Input placeholder="City..." value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} className="h-9 rounded-xl text-xs" />
              <Input placeholder="Area / Mohalla..." value={areaFilter} onChange={(e) => setAreaFilter(e.target.value)} className="h-9 rounded-xl text-xs" />
              <Input placeholder="Pin Code..." value={pinCodeFilter} onChange={(e) => setPinCodeFilter(e.target.value)} className="h-9 rounded-xl text-xs" maxLength={6} />
            </div>
          </motion.div>
        )}

        {type === 'people' ? (
          /* ===== PEOPLE DISCOVERY ===== */
          <div>
            <p className="text-xs text-muted-foreground mb-3 px-1">
              {debouncedQuery ? `Results for "${debouncedQuery}"` : 'Suggested people on Navadhyay'}
            </p>
            {peopleLoading ? (
              <div className="space-y-2">
                {[1,2,3,4].map(i => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border animate-pulse">
                    <div className="w-12 h-12 rounded-full bg-muted" />
                    <div className="flex-1 space-y-2"><div className="h-3 bg-muted rounded w-1/3" /><div className="h-2.5 bg-muted rounded w-1/2" /></div>
                  </div>
                ))}
              </div>
            ) : people.length === 0 ? (
              <div className="text-center py-16">
                <span className="text-4xl block mb-3">👥</span>
                <p className="text-muted-foreground text-sm">No people found. Try a different name or @handle.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {people.map((p: any) => (
                  <motion.button
                    key={p.user_id}
                    initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                    onClick={() => navigate(`/u/${p.username}`)}
                    className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border hover:shadow-md hover:border-accent/50 transition-all text-left"
                  >
                    {p.avatar_url ? (
                      <img src={p.avatar_url} alt="" className="w-12 h-12 rounded-full object-cover shrink-0" />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                        <User className="w-5 h-5 text-accent" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{p.display_name || 'User'}</p>
                      <p className="text-[11px] text-accent truncate">@{p.username}</p>
                      {p.city && <p className="text-[10px] text-muted-foreground truncate">📍 {p.city}</p>}
                    </div>
                  </motion.button>
                ))}
              </div>
            )}
          </div>
        ) : loading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => (
              <div key={i} className="rounded-2xl bg-card border border-border animate-pulse overflow-hidden">
                <div className="h-32 bg-muted" />
                <div className="p-3"><div className="h-4 bg-muted rounded w-3/4 mb-2" /><div className="h-3 bg-muted rounded w-1/2" /></div>
              </div>
            ))}
          </div>
        ) : isAllView ? (
          /* ===== MARKETPLACE ALL VIEW ===== */
          <div>
            {/* Libraries horizontal scroll */}
            {libraries.length > 0 && (
              <HScrollSection title="📖 Libraries Near You" onViewAll={() => setType('library')}>
                {libraries.map(lib => (
                  <LibraryCard key={lib.id} lib={lib} variant="horizontal" onClick={() => navigate(`/student/library/${lib.id}`)} />
                ))}
              </HScrollSection>
            )}

            {/* Hostels horizontal */}
            {hostels.length > 0 && (
              <HScrollSection title="🏨 Hostels" onViewAll={() => setType('hostel')}>
                {hostels.map(h => (
                  <div key={h.id} className="min-w-[180px] max-w-[180px] snap-start rounded-2xl bg-card border border-border overflow-hidden shrink-0 hover:shadow-lg transition-shadow">
                    <div className="h-24 bg-muted overflow-hidden">
                      {h.images && h.images.length > 0 ? <img src={h.images[0]} alt={h.name} className="w-full h-full object-cover" /> : (
                        <div className="w-full h-full flex items-center justify-center bg-blue-500/5"><span className="text-2xl">🏨</span></div>
                      )}
                    </div>
                    <div className="p-2.5">
                      <h3 className="font-semibold text-foreground text-xs truncate">{h.name}</h3>
                      {h.city && <p className="text-[10px] text-muted-foreground truncate">{h.city}</p>}
                      <p className="text-xs font-semibold text-accent mt-1">₹{h.rent}/mo</p>
                    </div>
                  </div>
                ))}
              </HScrollSection>
            )}

            {/* PGs horizontal */}
            {pgs.length > 0 && (
              <HScrollSection title="🏠 PG & Rooms" onViewAll={() => setType('pg')}>
                {pgs.map(p => (
                  <div key={p.id} className="min-w-[180px] max-w-[180px] snap-start rounded-2xl bg-card border border-border overflow-hidden shrink-0 hover:shadow-lg transition-shadow">
                    <div className="h-24 bg-muted overflow-hidden">
                      {p.images && p.images.length > 0 ? <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" /> : (
                        <div className="w-full h-full flex items-center justify-center bg-orange-500/5"><span className="text-2xl">🏠</span></div>
                      )}
                    </div>
                    <div className="p-2.5">
                      <h3 className="font-semibold text-foreground text-xs truncate">{p.name}</h3>
                      {p.city && <p className="text-[10px] text-muted-foreground truncate">{p.city}</p>}
                      <p className="text-xs font-semibold text-accent mt-1">₹{p.rent}/mo</p>
                    </div>
                  </div>
                ))}
              </HScrollSection>
            )}

            {/* Listings vertical grid */}
            {listings.length > 0 && (
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3 px-1">
                  <h2 className="text-sm font-bold text-foreground">🔧 Services & Listings</h2>
                  <button onClick={() => setType('listings')} className="text-xs text-accent font-medium flex items-center gap-0.5">
                    View All <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {listings.slice(0, 6).map(l => (
                    <motion.div key={l.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      className="rounded-2xl bg-card border border-border overflow-hidden cursor-pointer hover:shadow-lg transition-shadow"
                      onClick={() => setSelectedListing(l)}>
                      <div className="h-24 bg-muted overflow-hidden">
                        {l.image_url ? <img src={l.image_url} alt="" className="w-full h-full object-cover" /> : (
                          <div className="w-full h-full flex items-center justify-center bg-pink-500/5"><span className="text-2xl">🛒</span></div>
                        )}
                      </div>
                      <div className="p-2.5">
                        <h3 className="font-semibold text-foreground text-xs truncate">{l.title}</h3>
                        <ListingPoster userId={l.user_id} />
                        {l.price && <p className="text-xs font-semibold text-accent mt-0.5">₹{l.price}</p>}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {libraries.length === 0 && hostels.length === 0 && pgs.length === 0 && listings.length === 0 && (
              <div className="text-center py-16">
                <span className="text-4xl block mb-3">🔍</span>
                <p className="text-muted-foreground">No results found. Try searching or changing filters.</p>
              </div>
            )}
          </div>
        ) : (
          /* ===== FILTERED SINGLE-TYPE VIEW ===== */
          <div>
            {/* Libraries / Coaching */}
            {(type === 'library' || type === 'coaching') && (
              libraries.length === 0 ? <div className="text-center py-16"><p className="text-muted-foreground">No results found</p></div> : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {libraries.map(lib => (
                    <LibraryCard key={lib.id} lib={lib} variant="vertical" onClick={() => navigate(`/student/library/${lib.id}`)} />
                  ))}
                </div>
              )
            )}

            {/* Hostels */}
            {type === 'hostel' && (
              hostels.length === 0 ? <div className="text-center py-16"><p className="text-muted-foreground">No hostels found</p></div> : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {hostels.map(h => (
                    <div key={h.id} className="rounded-2xl bg-card border border-border overflow-hidden hover:shadow-lg transition-shadow">
                      <div className="h-32 bg-muted overflow-hidden">
                        {h.images && h.images.length > 0 ? <img src={h.images[0]} alt={h.name} className="w-full h-full object-cover" /> : (
                          <div className="w-full h-full flex items-center justify-center bg-blue-500/5"><span className="text-3xl">🏨</span></div>
                        )}
                      </div>
                      <div className="p-3.5">
                        <h3 className="font-semibold text-foreground text-sm mb-1">{h.name}</h3>
                        {h.address && <p className="text-xs text-muted-foreground flex items-center gap-1 mb-1"><MapPin className="w-3 h-3" />{h.address}</p>}
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-sm font-semibold text-accent">₹{h.rent}/mo</span>
                          {h.amenities && h.amenities.length > 0 && (
                            <div className="flex gap-1">{h.amenities.slice(0, 2).map(a => <Badge key={a} variant="outline" className="text-[9px]">{a}</Badge>)}</div>
                          )}
                        </div>
                        <Button variant="outline" size="sm" className="w-full mt-3 gap-1 text-xs" onClick={() => navigate('/student/chat-hub')}>
                          <MessageCircle className="w-3.5 h-3.5" /> Contact
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {/* PGs */}
            {type === 'pg' && (
              pgs.length === 0 ? <div className="text-center py-16"><p className="text-muted-foreground">No PGs found</p></div> : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {pgs.map(p => (
                    <div key={p.id} className="rounded-2xl bg-card border border-border overflow-hidden hover:shadow-lg transition-shadow">
                      <div className="h-32 bg-muted overflow-hidden">
                        {p.images && p.images.length > 0 ? <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" /> : (
                          <div className="w-full h-full flex items-center justify-center bg-orange-500/5"><span className="text-3xl">🏠</span></div>
                        )}
                      </div>
                      <div className="p-3.5">
                        <h3 className="font-semibold text-foreground text-sm mb-1">{p.name}</h3>
                        {p.address && <p className="text-xs text-muted-foreground flex items-center gap-1 mb-1"><MapPin className="w-3 h-3" />{p.address}</p>}
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-sm font-semibold text-accent">₹{p.rent}/mo</span>
                          {p.amenities && p.amenities.length > 0 && (
                            <div className="flex gap-1">{p.amenities.slice(0, 2).map(a => <Badge key={a} variant="outline" className="text-[9px]">{a}</Badge>)}</div>
                          )}
                        </div>
                        <Button variant="outline" size="sm" className="w-full mt-3 gap-1 text-xs" onClick={() => navigate('/student/chat-hub')}>
                          <MessageCircle className="w-3.5 h-3.5" /> Contact
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {/* Listings / Notes / Partner */}
            {(type === 'listings' || type === 'notes' || type === 'find_partner') && (
              listings.length === 0 ? <div className="text-center py-16"><p className="text-muted-foreground">No listings found</p></div> : (
                <div className="grid grid-cols-2 gap-3">
                  {listings.map(l => (
                    <motion.div key={l.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      className="rounded-2xl bg-card border border-border overflow-hidden cursor-pointer hover:shadow-lg transition-shadow"
                      onClick={() => setSelectedListing(l)}>
                      <div className="h-28 bg-muted overflow-hidden">
                        {l.image_url ? <img src={l.image_url} alt="" className="w-full h-full object-cover" /> : (
                          <div className="w-full h-full flex items-center justify-center bg-pink-500/5"><span className="text-2xl">🛒</span></div>
                        )}
                      </div>
                      <div className="p-2.5">
                        <ListingPoster userId={l.user_id} />
                        <h3 className="font-semibold text-foreground text-xs truncate">{l.title}</h3>
                        <span className="text-[10px] font-mono text-muted-foreground">{l.access_code}</span>
                        <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                          {l.price && <span className="font-semibold text-accent">₹{l.price}</span>}
                          {l.city && <span>{l.city}</span>}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )
            )}
          </div>
        )}
      </div>

      {/* Listing Detail Dialog */}
      <Dialog open={!!selectedListing} onOpenChange={() => setSelectedListing(null)}>
        <DialogContent className="max-w-sm max-h-[85vh] overflow-y-auto">
          {selectedListing && (
            <>
              <DialogHeader>
                <DialogTitle className="text-lg">{selectedListing.title}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-2">
                {selectedListing.image_url && (
                  <LazyImage src={selectedListing.image_url} alt="" className="w-full h-48 rounded-xl" />
                )}
                <Badge variant="secondary" className="text-xs">
                  {selectedListing.type === 'room_rent' ? '🏠 Room Rent' : selectedListing.type === 'notes_books' ? '📖 Notes & Books' : selectedListing.type === 'home_tuition' ? '🎓 Home Tuition' : selectedListing.type === 'find_partner' ? '🤝 Find Partner' : '🔧 Service'}
                </Badge>
                {selectedListing.description && <p className="text-sm text-muted-foreground">{selectedListing.description}</p>}
                {selectedListing.price && <div className="flex items-center gap-2 text-foreground font-semibold"><IndianRupee className="w-4 h-4" /> ₹{selectedListing.price}</div>}
                {selectedListing.address && <div className="flex items-start gap-2 text-sm text-muted-foreground"><MapPin className="w-4 h-4 shrink-0 mt-0.5" /><span>{selectedListing.address}</span></div>}
                {(selectedListing.city || selectedListing.area) && <div className="flex items-center gap-2 text-sm text-muted-foreground"><MapPin className="w-4 h-4" /><span>{[selectedListing.area, selectedListing.city].filter(Boolean).join(', ')}</span></div>}
                {selectedListing.contact && <div className="flex items-center gap-2 text-sm"><Phone className="w-4 h-4 text-muted-foreground" /><a href={`tel:${selectedListing.contact}`} className="text-accent font-medium">{selectedListing.contact}</a></div>}
                {selectedListing.tags && selectedListing.tags.length > 0 && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <Tag className="w-3.5 h-3.5 text-muted-foreground" />
                    {selectedListing.tags.map(tag => <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>)}
                  </div>
                )}
                <div className="text-xs text-muted-foreground font-mono">Code: {selectedListing.access_code}</div>
                <Button variant="outline" className="w-full gap-2 text-green-600 border-green-200 hover:bg-green-50" onClick={() => {
                  const text = encodeURIComponent(`Check out "${selectedListing.title}" on Navadhyay!\n${selectedListing.description ? selectedListing.description + '\n' : ''}${selectedListing.price ? '💰 ₹' + selectedListing.price + '\n' : ''}${selectedListing.city ? '📍 ' + selectedListing.city + '\n' : ''}Code: ${selectedListing.access_code}`);
                  window.open(`https://wa.me/?text=${text}`, '_blank');
                }}>
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                  Share on WhatsApp
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <FloatingChatButton />
      <StudentBottomNav />
      <CoachMark
        id="discover_pin_intro"
        title="Find seats near you"
        text="Type your pin code or area to discover libraries, PGs and hostels in your locality."
        position="bottom-right"
      />
    </div>
    </StudentDesktopShell>
  );
};

export default StudentSearch;
