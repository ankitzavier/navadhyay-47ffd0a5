import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Search, MapPin, Clock, IndianRupee, ArrowLeft, Filter, X, Compass, SlidersHorizontal, Phone, Tag, MessageCircle, Star } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import StudentBottomNav from '@/components/StudentBottomNav';
import FloatingChatButton from '@/components/FloatingChatButton';
import { motion } from 'framer-motion';
import LazyImage from '@/components/LazyImage';

interface Library { id: string; name: string; address: string | null; total_seats: number; monthly_rate: number | null; hourly_rate: number | null; opening_time: string | null; closing_time: string | null; pricing_model: string; }
interface Hostel { id: string; name: string; address: string | null; city: string | null; rent: number | null; amenities: string[]; }
interface PG { id: string; name: string; address: string | null; city: string | null; rent: number | null; amenities: string[]; }
interface Listing { id: string; title: string; type: string; description: string | null; price: number | null; city: string | null; area: string | null; access_code: string; image_url?: string | null; tags?: string[]; user_id: string; contact?: string | null; address?: string | null; google_review_link?: string | null; pin_code?: string | null; }

const typeOptions = [
  { key: 'library', label: 'Libraries' },
  { key: 'hostel', label: 'Hostels' },
  { key: 'pg', label: 'PG / Rooms' },
  { key: 'coaching', label: 'Coaching' },
  { key: 'listings', label: 'Listings' },
  { key: 'notes', label: 'Notes' },
  { key: 'find_partner', label: 'Find Partner' },
];

const exploreCategories = [
  { key: 'pg', label: '🏠 PG & Rooms', color: 'bg-orange-500/10' },
  { key: 'hostel', label: '🏨 Hostels', color: 'bg-blue-500/10' },
  { key: 'coaching', label: '📚 Coaching', color: 'bg-purple-500/10' },
  { key: 'library', label: '📖 Libraries', color: 'bg-accent/10' },
  { key: 'notes', label: '📝 Notes & Books', color: 'bg-green-500/10' },
  { key: 'listings', label: '🔧 Services', color: 'bg-pink-500/10' },
  { key: 'find_partner', label: '🤝 Find Partner', color: 'bg-teal-500/10' },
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
  const [type, setType] = useState(searchParams.get('type') || 'library');
  const [cityFilter, setCityFilter] = useState('');
  const [pinCodeFilter, setPinCodeFilter] = useState('');
  const [areaFilter, setAreaFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [postFilter, setPostFilter] = useState<string>('both');
  const [exploreMode, setExploreMode] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [adminUserIds, setAdminUserIds] = useState<string[]>([]);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);

  useEffect(() => {
    supabase.from('user_roles').select('user_id').eq('role', 'admin').then(({ data }) => {
      setAdminUserIds((data || []).map((r: any) => r.user_id));
    });
  }, []);

  useEffect(() => { const timer = setTimeout(() => setDebouncedQuery(query), 300); return () => clearTimeout(timer); }, [query]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      if (type === 'library' || type === 'coaching') {
        let q = supabase.from('libraries').select('id, name, address, total_seats, monthly_rate, hourly_rate, opening_time, closing_time, pricing_model') as any;
        if (type === 'coaching') q = q.eq('business_type', 'coaching');
        else q = q.eq('business_type', 'library');
        if (debouncedQuery) q = q.or(`name.ilike.%${debouncedQuery}%,address.ilike.%${debouncedQuery}%`);
        if (cityFilter) q = q.ilike('address', `%${cityFilter}%`);
        if (areaFilter) q = q.ilike('address', `%${areaFilter}%`);
        if (districtFilter) q = q.ilike('address', `%${districtFilter}%`);
        const { data } = await q.limit(20);
        setLibraries(data || []);
        setTotalCount(data?.length || 0);
      } else if (type === 'hostel') {
        let q = supabase.from('hostels').select('id, name, address, city, rent, amenities');
        if (debouncedQuery) q = q.or(`name.ilike.%${debouncedQuery}%,address.ilike.%${debouncedQuery}%,city.ilike.%${debouncedQuery}%`);
        if (cityFilter) q = q.ilike('city', `%${cityFilter}%`);
        if (areaFilter) q = q.ilike('address', `%${areaFilter}%`);
        const { data } = await q.limit(20);
        setHostels(data || []);
        setTotalCount(data?.length || 0);
      } else if (type === 'pg') {
        let q = supabase.from('pgs').select('id, name, address, city, rent, amenities');
        if (debouncedQuery) q = q.or(`name.ilike.%${debouncedQuery}%,address.ilike.%${debouncedQuery}%,city.ilike.%${debouncedQuery}%`);
        if (cityFilter) q = q.ilike('city', `%${cityFilter}%`);
        if (areaFilter) q = q.ilike('address', `%${areaFilter}%`);
        const { data } = await q.limit(20);
        setPgs(data || []);
        setTotalCount(data?.length || 0);
      } else {
        let q = supabase.from('listings').select('id, title, type, description, price, city, area, access_code, image_url, tags, user_id, contact, address, google_review_link, pin_code');
        if (type === 'notes') q = q.eq('type', 'notes_books');
        else if (type === 'find_partner') q = q.eq('type', 'find_partner');
        if (debouncedQuery) q = q.or(`title.ilike.%${debouncedQuery}%,city.ilike.%${debouncedQuery}%,area.ilike.%${debouncedQuery}%`);
        if (cityFilter) q = q.ilike('city', `%${cityFilter}%`);
        if (areaFilter) q = q.ilike('area', `%${areaFilter}%`);
        const { data } = await q.limit(50);
        let filtered = (data as any) || [];
        if (postFilter === 'admin' && adminUserIds.length > 0) {
          filtered = filtered.filter((l: any) => adminUserIds.includes(l.user_id));
        } else if (postFilter === 'student' && adminUserIds.length > 0) {
          filtered = filtered.filter((l: any) => !adminUserIds.includes(l.user_id));
        }
        setListings(filtered);
        setTotalCount(filtered.length);
      }
      setLoading(false);
    };
    fetchData();
  }, [debouncedQuery, type, cityFilter, areaFilter, districtFilter, postFilter, adminUserIds, pinCodeFilter]);

  const activeLabel = typeOptions.find(t => t.key === type)?.label || 'Results';
  const hasActiveFilters = cityFilter || areaFilter || districtFilter || pinCodeFilter;
  const clearFilters = () => { setCityFilter(''); setAreaFilter(''); setDistrictFilter(''); setPinCodeFilter(''); };
  

  if (exploreMode) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <div className="px-4 pt-6 max-w-lg mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <Button variant="ghost" size="icon" onClick={() => setExploreMode(false)}><ArrowLeft className="w-5 h-5" /></Button>
            <h1 className="text-xl font-bold text-foreground">Explore</h1>
          </div>
          <div className="space-y-6">
            {exploreCategories.map(cat => (
              <div key={cat.key}>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-foreground">{cat.label}</h2>
                  <button onClick={() => { setType(cat.key); setExploreMode(false); }} className="text-xs text-accent font-medium">View All →</button>
                </div>
                <div className={`p-6 rounded-2xl ${cat.color} border border-border cursor-pointer hover:shadow-md transition-shadow`}
                  onClick={() => { setType(cat.key); setExploreMode(false); }}>
                  <p className="text-sm text-foreground font-medium">Browse all {cat.label.split(' ').slice(1).join(' ')}</p>
                  <p className="text-xs text-muted-foreground mt-1">Tap to explore</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <StudentBottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6 max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground flex-1">Discover</h1>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">{totalCount} posts</Badge>
            <Button variant="outline" size="sm" className="h-8 gap-1" onClick={() => setExploreMode(true)}>
              <Compass className="w-3.5 h-3.5" /> Explore
            </Button>
          </div>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder={`Search ${activeLabel.toLowerCase()}...`} value={query} onChange={(e) => setQuery(e.target.value)} className="pl-10 h-11 rounded-xl" />
        </div>

        {/* Type tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-3 no-scrollbar">
          {typeOptions.map(t => (
            <button key={t.key} onClick={() => setType(t.key)}
              className={`px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${type === t.key ? 'bg-accent text-accent-foreground shadow-sm' : 'bg-muted text-muted-foreground'}`}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Filter toggle & post filter */}
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <button onClick={() => setShowFilters(!showFilters)} className="flex items-center gap-1 text-xs text-muted-foreground px-3 py-1.5 rounded-lg bg-muted hover:bg-muted/80">
            <Filter className="w-3 h-3" /> Filters
          </button>
          {cityFilter && <Badge variant="secondary" className="text-xs gap-1">City: {cityFilter} <X className="w-3 h-3 cursor-pointer" onClick={() => setCityFilter('')} /></Badge>}
          {areaFilter && <Badge variant="secondary" className="text-xs gap-1">Area: {areaFilter} <X className="w-3 h-3 cursor-pointer" onClick={() => setAreaFilter('')} /></Badge>}
          {districtFilter && <Badge variant="secondary" className="text-xs gap-1">District: {districtFilter} <X className="w-3 h-3 cursor-pointer" onClick={() => setDistrictFilter('')} /></Badge>}
          {hasActiveFilters && <button onClick={clearFilters} className="text-[10px] text-destructive font-medium">Clear all</button>}
          <div className="ml-auto">
            <Select value={postFilter} onValueChange={setPostFilter}>
              <SelectTrigger className="h-8 w-[120px] text-xs rounded-lg">
                <SlidersHorizontal className="w-3 h-3 mr-1" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="both">All Posts</SelectItem>
                <SelectItem value="student">Student Only</SelectItem>
                <SelectItem value="admin">Admin Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {showFilters && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className="mb-4 space-y-2">
            <Input placeholder="Filter by city..." value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} className="h-10 rounded-xl text-sm" />
            <Input placeholder="Filter by area / mohalla..." value={areaFilter} onChange={(e) => setAreaFilter(e.target.value)} className="h-10 rounded-xl text-sm" />
            <Input placeholder="Filter by district..." value={districtFilter} onChange={(e) => setDistrictFilter(e.target.value)} className="h-10 rounded-xl text-sm" />
            <Input placeholder="Filter by pin code..." value={pinCodeFilter} onChange={(e) => setPinCodeFilter(e.target.value)} className="h-10 rounded-xl text-sm" maxLength={6} />
          </motion.div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1,2,3,4].map(i => (
              <div key={i} className="p-4 rounded-2xl bg-card border border-border animate-pulse">
                <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                <div className="h-3 bg-muted rounded w-1/2 mb-2" />
                <div className="h-3 bg-muted rounded w-1/3" />
              </div>
            ))}
          </div>
        ) : (type === 'library' || type === 'coaching') ? (
          libraries.length === 0 ? <div className="text-center py-16"><p className="text-muted-foreground">No {activeLabel.toLowerCase()} found</p></div> : (
            <div className="space-y-3">
              {libraries.map((lib, i) => (
                <motion.div key={lib.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                  className="p-4 rounded-2xl bg-card border border-border cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => navigate(`/student/library/${lib.id}`)}>
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-semibold text-foreground">{lib.name}</h3>
                      <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-accent/15" title="Verified Library">
                        <Star className="w-2.5 h-2.5 fill-accent text-accent" />
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <StarRating libraryId={lib.id} />
                      <Badge variant="secondary" className="text-xs">{lib.total_seats} seats</Badge>
                    </div>
                  </div>
                  {lib.address && <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-2"><MapPin className="w-3.5 h-3.5" /><span>{lib.address}</span></div>}
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    {lib.opening_time && lib.closing_time && <div className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /><span>{lib.opening_time.slice(0, 5)} - {lib.closing_time.slice(0, 5)}</span></div>}
                    <div className="flex items-center gap-1"><IndianRupee className="w-3.5 h-3.5" /><span>{lib.pricing_model === 'hourly' ? `₹${lib.hourly_rate}/hr` : `₹${lib.monthly_rate}/mo`}</span></div>
                  </div>
                </motion.div>
              ))}
            </div>
          )
        ) : type === 'hostel' ? (
          hostels.length === 0 ? <div className="text-center py-16"><p className="text-muted-foreground">No hostels found</p></div> : (
            <div className="space-y-3">
              {hostels.map((h, i) => (
                <motion.div key={h.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="p-4 rounded-2xl bg-card border border-border hover:shadow-md transition-shadow">
                  <h3 className="font-semibold text-foreground mb-1">{h.name}</h3>
                  {h.address && <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-1"><MapPin className="w-3.5 h-3.5" /><span>{h.address}</span></div>}
                  {h.city && <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2"><MapPin className="w-3 h-3" /><span>{h.city}</span></div>}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-sm font-semibold text-accent"><IndianRupee className="w-3.5 h-3.5" /><span>₹{h.rent}/mo</span></div>
                    {h.amenities && h.amenities.length > 0 && (
                      <div className="flex gap-1">{h.amenities.slice(0, 3).map((a: string) => <Badge key={a} variant="outline" className="text-[9px]">{a}</Badge>)}</div>
                    )}
                  </div>
                  <Button variant="outline" size="sm" className="w-full mt-3 gap-1 text-xs" onClick={() => navigate('/student/chat-hub')}>
                    <MessageCircle className="w-3.5 h-3.5" /> Contact via Chat
                  </Button>
                </motion.div>
              ))}
            </div>
          )
        ) : type === 'pg' ? (
          pgs.length === 0 ? <div className="text-center py-16"><p className="text-muted-foreground">No PGs found</p></div> : (
            <div className="space-y-3">
              {pgs.map((p, i) => (
                <motion.div key={p.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="p-4 rounded-2xl bg-card border border-border hover:shadow-md transition-shadow">
                  <h3 className="font-semibold text-foreground mb-1">{p.name}</h3>
                  {p.address && <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-1"><MapPin className="w-3.5 h-3.5" /><span>{p.address}</span></div>}
                  {p.city && <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2"><MapPin className="w-3 h-3" /><span>{p.city}</span></div>}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-sm font-semibold text-accent"><IndianRupee className="w-3.5 h-3.5" /><span>₹{p.rent}/mo</span></div>
                    {p.amenities && p.amenities.length > 0 && (
                      <div className="flex gap-1">{p.amenities.slice(0, 3).map((a: string) => <Badge key={a} variant="outline" className="text-[9px]">{a}</Badge>)}</div>
                    )}
                  </div>
                  <Button variant="outline" size="sm" className="w-full mt-3 gap-1 text-xs" onClick={() => navigate('/student/chat-hub')}>
                    <MessageCircle className="w-3.5 h-3.5" /> Contact via Chat
                  </Button>
                </motion.div>
              ))}
            </div>
          )
        ) : (
          listings.length === 0 ? <div className="text-center py-16"><p className="text-muted-foreground">No listings found</p></div> : (
            <div className="space-y-3">
              {listings.map((l, i) => (
                <motion.div key={l.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                  className="p-4 rounded-2xl bg-card border border-border cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => setSelectedListing(l)}>
                  {l.image_url && <LazyImage src={l.image_url} alt="" className="w-full h-32 rounded-xl mb-3" />}
                  <div className="flex items-start justify-between mb-1">
                    <h3 className="font-semibold text-foreground">{l.title}</h3>
                    <span className="text-xs font-mono bg-accent/10 text-accent px-2 py-0.5 rounded">{l.access_code}</span>
                  </div>
                  {l.tags && l.tags.length > 0 && (
                    <div className="flex gap-1 mb-2">
                      {l.tags.map((tag: string) => (
                        <Badge key={tag} variant="outline" className="text-[10px]">{tag}</Badge>
                      ))}
                    </div>
                  )}
                  {l.description && <p className="text-sm text-muted-foreground mb-1 line-clamp-2">{l.description}</p>}
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    {l.price && <span>₹{l.price}</span>}
                    {l.city && <span>{l.city}</span>}
                    {l.area && <span>{l.area}</span>}
                  </div>
                </motion.div>
              ))}
            </div>
          )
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
                {selectedListing.description && (
                  <p className="text-sm text-muted-foreground">{selectedListing.description}</p>
                )}
                {selectedListing.price && (
                  <div className="flex items-center gap-2 text-foreground font-semibold">
                    <IndianRupee className="w-4 h-4" /> ₹{selectedListing.price}
                  </div>
                )}
                {selectedListing.address && (
                  <div className="flex items-start gap-2 text-sm text-muted-foreground">
                    <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{selectedListing.address}</span>
                  </div>
                )}
                {(selectedListing.city || selectedListing.area) && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="w-4 h-4" />
                    <span>{[selectedListing.area, selectedListing.city].filter(Boolean).join(', ')}</span>
                  </div>
                )}
                {selectedListing.contact && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    <a href={`tel:${selectedListing.contact}`} className="text-accent font-medium">{selectedListing.contact}</a>
                  </div>
                )}
                {selectedListing.tags && selectedListing.tags.length > 0 && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <Tag className="w-3.5 h-3.5 text-muted-foreground" />
                    {selectedListing.tags.map((tag: string) => (
                      <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
                    ))}
                  </div>
                )}
                {selectedListing.google_review_link && (
                  <a href={selectedListing.google_review_link} target="_blank" rel="noopener noreferrer"
                    className="block text-sm text-accent underline">View on Google →</a>
                )}
                <div className="text-xs text-muted-foreground font-mono">Code: {selectedListing.access_code}</div>
                <Button
                  variant="outline"
                  className="w-full gap-2 text-green-600 border-green-200 hover:bg-green-50"
                  onClick={() => {
                    const text = encodeURIComponent(
                      `Check out "${selectedListing.title}" on Navadhyay!\n${selectedListing.description ? selectedListing.description + '\n' : ''}${selectedListing.price ? '💰 ₹' + selectedListing.price + '\n' : ''}${selectedListing.city ? '📍 ' + selectedListing.city + '\n' : ''}Code: ${selectedListing.access_code}`
                    );
                    window.open(`https://wa.me/?text=${text}`, '_blank');
                  }}
                >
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
    </div>
  );
};

export default StudentSearch;
