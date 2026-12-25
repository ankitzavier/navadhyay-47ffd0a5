import { useEffect, useState } from 'react';
import { useNavigate, useParams } from '@/lib/router-compat';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  ArrowLeft, Share2, MoreVertical, MessageCircle, Phone, MapPin, Lock, Flag, Loader2,
  Rows3, LayoutGrid, Flame, Sparkles, Send, Navigation, EyeOff,
} from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import LazyImage from '@/components/LazyImage';
import MapPreview from '@/components/maps/MapPreview';
import SaveButton from '@/components/SaveButton';
import { pushRecentlyViewed } from '@/hooks/useRecentlyViewed';
import { Eye } from 'lucide-react';
import { LISTING_COLUMNS, fetchListingContact } from '@/lib/dbColumns';

const typeLabels: Record<string, string> = {
  notes_books: '📚 Book / Notes',
  room_rent: '🪑 Room',
  home_tuition: '🎓 Tuition',
  coaching: '🏫 Coaching',
  find_partner: '🤝 Study partner',
  service: '🔧 Service',
};

const QUICK_MESSAGES = [
  'Hi! Is this still available?',
  'Can I see more photos?',
  "What's your best price?",
];

const ListingDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [reporting, setReporting] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [galleryMode, setGalleryMode] = useState<'slide' | 'full'>('slide');
  const [quickMsg, setQuickMsg] = useState(QUICK_MESSAGES[0]);
  const [sending, setSending] = useState(false);
  const [viewerCoords, setViewerCoords] = useState<{ lat: number; lng: number } | null>(() => {
    try {
      const cached = localStorage.getItem('viewer-coords');
      return cached ? JSON.parse(cached) : null;
    } catch { return null; }
  });
  // 'granted' once we have coords, 'denied' if user blocked, 'unknown' if we haven't asked
  const [geoState, setGeoState] = useState<'unknown' | 'requesting' | 'granted' | 'denied'>(() => {
    try {
      if (localStorage.getItem('viewer-coords')) return 'granted';
      if (localStorage.getItem('viewer-coords-denied') === '1') return 'denied';
    } catch {}
    return 'unknown';
  });
  const [hideDistance, setHideDistance] = useState<boolean>(() => {
    try { return localStorage.getItem('hide_distance_chip') === '1'; } catch { return false; }
  });

  const requestLocation = () => {
    if (!navigator.geolocation) { toast.error('Location not supported on this device'); return; }
    setGeoState('requesting');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const c = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        try {
          localStorage.setItem('viewer-coords', JSON.stringify(c));
          localStorage.removeItem('viewer-coords-denied');
        } catch {}
        setViewerCoords(c);
        setGeoState('granted');
        toast.success('Location enabled');
      },
      () => {
        try { localStorage.setItem('viewer-coords-denied', '1'); } catch {}
        setGeoState('denied');
        toast.error('Could not get location. Check browser permissions.');
      },
      { maximumAge: 60_000 * 30, timeout: 8000, enableHighAccuracy: true }
    );
  };

  const toggleHideDistance = (v: boolean) => {
    setHideDistance(v);
    try {
      if (v) localStorage.setItem('hide_distance_chip', '1');
      else localStorage.removeItem('hide_distance_chip');
    } catch {}
  };

  const haversineKm = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
    const R = 6371;
    const dLat = (b.lat - a.lat) * Math.PI / 180;
    const dLng = (b.lng - a.lng) * Math.PI / 180;
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  };


  const { data: listing, isLoading } = useQuery({
    queryKey: ['listing-detail', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('listings').select(LISTING_COLUMNS).eq('id', id!).maybeSingle();
      if (error) throw error;
      if (!data) return data;
      // contact + address are served server-side and masked when the seller hid them
      const priv = await fetchListingContact(id!);
      return { ...(data as any), contact: priv.contact, address: priv.address } as any;
    },
    enabled: !!id,
  });


  const { data: owner } = useQuery({
    queryKey: ['listing-owner', listing?.user_id],
    queryFn: async () => {
      const { data } = await supabase
        .from('profiles_public')
        .select('display_name, username, avatar_url, study_sessions, is_verified')
        .eq('user_id', listing!.user_id)
        .maybeSingle();
      return data as any;
    },
    enabled: !!listing?.user_id,
  });

  // Other active listings count by the same seller
  const { data: ownerStats } = useQuery({
    queryKey: ['listing-owner-stats', listing?.user_id],
    enabled: !!listing?.user_id,
    queryFn: async () => {
      const { count } = await supabase
        .from('listings')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', listing!.user_id)
        .is('sold_at', null);
      return { activeListings: count ?? 0 };
    },
  });

  const photos: string[] = listing ? [
    ...(((listing as any).image_urls as string[]) || []),
    ...(listing.image_url && !(((listing as any).image_urls as string[])?.includes(listing.image_url)) ? [listing.image_url] : []),
  ].filter(Boolean) : [];

  // Dynamic OG / Twitter meta tags for share preview
  useEffect(() => {
    if (!listing) return;
    const prevTitle = document.title;
    const cleanDesc = (listing.description || `${typeLabels[listing.type] || 'Listing'} on Navadhyay`).slice(0, 160);
    const projectRef = (import.meta.env["VITE_SUPABASE_URL"] as string).replace('https://', '').split('.')[0];
    const ogImage = `https://${projectRef}.functions.supabase.co/og-listing-card?id=${listing.id}`;
    const url = window.location.href;
    const pageTitle = `${listing.title} · Navadhyay`;
    document.title = pageTitle;
    const setMeta = (selector: string, attr: 'name' | 'property', key: string, value: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(selector);
      if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
      el.setAttribute('content', value);
    };
    setMeta('meta[name="description"]', 'name', 'description', cleanDesc);
    setMeta('meta[property="og:title"]', 'property', 'og:title', pageTitle);
    setMeta('meta[property="og:description"]', 'property', 'og:description', cleanDesc);
    setMeta('meta[property="og:image"]', 'property', 'og:image', ogImage);
    setMeta('meta[property="og:url"]', 'property', 'og:url', url);
    setMeta('meta[property="og:type"]', 'property', 'og:type', 'product');
    setMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', pageTitle);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', cleanDesc);
    setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', ogImage);
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
    canonical.href = url;
    return () => { document.title = prevTitle; };
  }, [listing]);

  // Increment view count + remember in recently-viewed (skip for owner)
  useEffect(() => {
    if (!listing || !user) return;
    if (listing.user_id === user.id) return;
    (async () => { try { await supabase.rpc('increment_listing_views' as any, { _listing_id: listing.id }); } catch {} })();
    pushRecentlyViewed({
      type: 'listing',
      id: listing.id,
      title: listing.title,
      image: (listing as any).image_urls?.[0] || listing.image_url || undefined,
      price: listing.price ?? null,
    });
  }, [listing?.id, user?.id]);

  const privacyToggle = useMutation({
    mutationFn: async ({ field, value }: { field: 'hide_address' | 'hide_contact'; value: boolean }) => {
      const { error } = await supabase.from('listings').update({ [field]: value } as any).eq('id', id!);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['listing-detail', id] }); toast.success('Privacy updated'); },
    onError: (e: any) => toast.error(e.message || 'Could not update'),
  });

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>;
  }
  if (!listing) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6">
        <p className="text-muted-foreground">Listing not found.</p>
        <Button onClick={() => navigate(-1)}>Go back</Button>
      </div>
    );
  }

  const isOwner = user?.id === listing.user_id;
  const isApproved = (listing as any).approval_status === 'approved';

  if (!isOwner && !isApproved) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-muted-foreground">This listing isn't available right now.</p>
        <Button onClick={() => navigate(-1)}>Go back</Button>
      </div>
    );
  }

  const hideAddr = (listing as any).hide_address;
  const hideContact = (listing as any).hide_contact;

  const share = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: listing.title, url }).catch(() => {});
    } else {
      navigator.clipboard.writeText(url);
      toast.success('Link copied');
    }
  };

  const report = async () => {
    if (reporting) return;
    setReporting(true);
    const { error } = await supabase.from('listings').update({ flagged: true, flag_reason: 'User reported' } as any).eq('id', listing.id);
    if (error) toast.error('Could not report');
    else toast.success('Reported. Our team will review.');
    setReporting(false);
  };

  const sendQuickRequest = async () => {
    if (!user || !quickMsg.trim()) return;
    setSending(true);
    try {
      const text = `${quickMsg.trim()}\n— about "${listing.title}"`;
      const { error } = await supabase.from('messages').insert({
        sender_id: user.id,
        receiver_id: listing.user_id,
        text,
      });
      if (error) throw error;
      toast.success('Message sent — opening chat…');
      setTimeout(() => navigate(`/student/chat-hub?to=${listing.user_id}`), 400);
    } catch (e: any) {
      toast.error(e.message || 'Could not send');
    } finally {
      setSending(false);
    }
  };

  const openChat = () => {
    const prefill = encodeURIComponent(`Hi! Is "${listing.title}" still available?`);
    navigate(`/student/chat-hub?to=${listing.user_id}&prefill=${prefill}`);
  };

  return (
    <div className="min-h-screen bg-background pb-28">
      {/* Top bar */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border px-3 py-2 flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
        <h1 className="text-sm font-semibold text-foreground flex-1 truncate">Listing</h1>
        {!isOwner && <SaveButton type="listing" id={listing.id} className="w-9 h-9" />}
        <Button variant="ghost" size="icon" onClick={share}><Share2 className="w-4 h-4" /></Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreVertical className="w-4 h-4" /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {!isOwner && !hideContact && listing.contact && (
              <DropdownMenuItem onClick={() => window.open(`tel:${listing.contact}`)}><Phone className="w-4 h-4 mr-2" /> Call seller</DropdownMenuItem>
            )}
            {!isOwner && (
              <DropdownMenuItem onClick={() => {
                const text = `Check this out on Navadhyay: ${listing.title}`;
                window.open(`https://wa.me/?text=${encodeURIComponent(text + ' ' + window.location.href)}`, '_blank');
              }}><Share2 className="w-4 h-4 mr-2" /> Share on WhatsApp</DropdownMenuItem>
            )}
            {!isOwner && (
              <DropdownMenuItem onClick={report} className="text-destructive"><Flag className="w-4 h-4 mr-2" /> Report listing</DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="max-w-lg mx-auto">
        {/* Gallery with mode toggle */}
        {photos.length > 0 && (
          <>
            {photos.length > 1 && (
              <div className="flex items-center justify-end gap-1 px-3 pt-2">
                <button
                  onClick={() => setGalleryMode('slide')}
                  className={`flex items-center gap-1 text-[10px] px-2 py-1 rounded-md transition ${galleryMode === 'slide' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-muted'}`}
                >
                  <LayoutGrid className="w-3 h-3" /> Slide
                </button>
                <button
                  onClick={() => setGalleryMode('full')}
                  className={`flex items-center gap-1 text-[10px] px-2 py-1 rounded-md transition ${galleryMode === 'full' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-muted'}`}
                >
                  <Rows3 className="w-3 h-3" /> Full
                </button>
              </div>
            )}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {galleryMode === 'full' ? (
                <div className="space-y-2">
                  {photos.map((p, i) => (
                    <button
                      key={i}
                      onClick={() => { setLightboxIndex(i); setLightboxOpen(true); }}
                      className="block w-full"
                      aria-label={`Open photo ${i + 1}`}
                    >
                      <LazyImage
                        src={p}
                        alt={`${listing.title} ${i + 1}`}
                        className="w-full"
                        loading={i === 0 ? 'eager' : 'lazy'}
                        sizes="(max-width: 768px) 100vw, 42rem"
                      />
                    </button>
                  ))}
                </div>
              ) : photos.length === 1 ? (
                <button
                  onClick={() => { setLightboxIndex(0); setLightboxOpen(true); }}
                  className="block w-full"
                  aria-label="Open photo"
                >
                  <LazyImage
                    src={photos[0]}
                    alt={listing.title}
                    className="w-full aspect-square"
                    loading="eager"
                    sizes="(max-width: 768px) 100vw, 42rem"
                  />
                </button>
              ) : (
                <Carousel>
                  <CarouselContent>
                    {photos.map((p, i) => (
                      <CarouselItem key={i}>
                        <button
                          onClick={() => { setLightboxIndex(i); setLightboxOpen(true); }}
                          className="block w-full"
                          aria-label={`Open photo ${i + 1}`}
                        >
                          <LazyImage
                            src={p}
                            alt={`${listing.title} ${i + 1}`}
                            className="w-full aspect-square"
                            loading={i === 0 ? 'eager' : 'lazy'}
                            sizes="(max-width: 768px) 100vw, 42rem"
                          />
                        </button>
                      </CarouselItem>
                    ))}
                  </CarouselContent>
                  <CarouselPrevious className="left-2" />
                  <CarouselNext className="right-2" />
                </Carousel>
              )}
            </motion.div>
          </>
        )}
        {photos.length === 0 && (
          <div className="w-full aspect-square bg-muted flex items-center justify-center">
            <span className="text-6xl">{(typeLabels[listing.type] || '📦').split(' ')[0]}</span>
          </div>
        )}

        <div className="px-4 py-4 space-y-4">
          {/* Status banner for owner */}
          {isOwner && !isApproved && (
            <div className="rounded-xl bg-yellow-500/10 border border-yellow-500/30 p-3 text-xs text-yellow-700 dark:text-yellow-400">
              ⏳ Pending review. Only you can see this until approved.
            </div>
          )}

          {/* Title block */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
              <Badge variant="secondary" className="text-[10px]">{typeLabels[listing.type] || listing.type}</Badge>
              {(() => {
                const lat = (listing as any).latitude;
                const lng = (listing as any).longitude;
                const hasCoords = typeof lat === 'number' && typeof lng === 'number';
                if (!hasCoords || hideAddr || hideDistance) return null;
                if (geoState === 'granted' && viewerCoords) {
                  const km = haversineKm(viewerCoords, { lat, lng });
                  const label = km < 1 ? `${Math.round(km * 1000)} m away` : `~${km.toFixed(1)} km away`;
                  return (
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px] gap-1"><MapPin className="w-3 h-3" /> {label}</Badge>
                      <button
                        onClick={() => toggleHideDistance(true)}
                        className="text-[10px] text-muted-foreground hover:text-foreground inline-flex items-center gap-0.5"
                        title="Hide distance for all listings"
                      >
                        <EyeOff className="w-3 h-3" />
                      </button>
                    </div>
                  );
                }
                if (geoState === 'denied') {
                  return (
                    <button
                      onClick={requestLocation}
                      className="text-[10px] px-2 py-1 rounded-full border border-border text-muted-foreground hover:text-foreground hover:border-accent inline-flex items-center gap-1"
                    >
                      <MapPin className="w-3 h-3" /> Location off · Retry
                    </button>
                  );
                }
                return null;
              })()}
            </div>

            {/* Allow-location inline prompt — only when coords exist on the listing and we haven't asked yet */}
            {(() => {
              const lat = (listing as any).latitude;
              const lng = (listing as any).longitude;
              const hasCoords = typeof lat === 'number' && typeof lng === 'number';
              if (!hasCoords || hideAddr || hideDistance) return null;
              if (geoState !== 'unknown' && geoState !== 'requesting') return null;
              return (
                <div className="mb-3 rounded-xl border border-accent/30 bg-accent/5 p-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-accent/15 flex items-center justify-center shrink-0">
                    <Navigation className="w-4 h-4 text-accent" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-foreground">Allow location to see distance</p>
                    <p className="text-[11px] text-muted-foreground">We only use it on your device — never stored on our servers.</p>
                  </div>
                  <Button size="sm" className="h-8 text-xs" onClick={requestLocation} disabled={geoState === 'requesting'}>
                    {geoState === 'requesting' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Allow'}
                  </Button>
                </div>
              );
            })()}

            {/* If user globally hid distance — small "Show distance" toggle so it's recoverable */}
            {hideDistance && (
              <button
                onClick={() => toggleHideDistance(false)}
                className="mb-3 text-[10px] text-muted-foreground hover:text-accent inline-flex items-center gap-1"
              >
                <MapPin className="w-3 h-3" /> Show distance
              </button>
            )}

            <h2 className="text-2xl font-bold text-foreground leading-tight">{listing.title}</h2>
            <div className="flex items-center justify-between gap-2 mt-2">
              {(listing.price !== null && listing.price !== undefined) ? (
                <p className="text-2xl font-bold text-accent">
                  {Number(listing.price) === 0 ? 'Free 🎁' : `₹${listing.price}`}
                </p>
              ) : <span />}
              {((listing as any).views ?? 0) >= 5 && (
                <span className="text-[11px] text-muted-foreground inline-flex items-center gap-1">
                  <Eye className="w-3 h-3" /> 🔥 {(listing as any).views} viewed
                </span>
              )}
            </div>
          </div>

          {/* Description */}
          {listing.description && (
            <Card className="border-0 shadow-xs">
              <CardContent className="p-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Description</p>
                <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{listing.description}</p>
              </CardContent>
            </Card>
          )}

          {/* Location */}
          {(listing.area || listing.city || listing.pin_code || listing.address) && (
            <Card className="border-0 shadow-xs">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin className="w-3 h-3" /> Location
                  </p>
                  {isOwner && (
                    <label className="flex items-center gap-1.5 text-[10px] text-muted-foreground cursor-pointer">
                      <Lock className="w-3 h-3" /> Hide exact address
                      <Switch
                        checked={!!hideAddr}
                        onCheckedChange={(v) => privacyToggle.mutate({ field: 'hide_address', value: v })}
                      />
                    </label>
                  )}
                </div>
                <p className="text-sm text-foreground">
                  {[listing.area, listing.city, listing.pin_code].filter(Boolean).join(' · ') || '—'}
                </p>
                {!hideAddr && listing.address && (
                  <p className="text-sm text-muted-foreground mt-1">{listing.address}</p>
                )}
                {hideAddr && !isOwner && (
                  <p className="text-[11px] text-muted-foreground mt-1 inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Exact address hidden — message seller for details.
                  </p>
                )}
                {(() => {
                  const lat = (listing as any).latitude;
                  const lng = (listing as any).longitude;
                  const hasCoords = typeof lat === 'number' && typeof lng === 'number';
                  if (hideAddr && !isOwner) return null;
                  const q = hasCoords
                    ? `${lat},${lng}`
                    : [listing.address, listing.area, listing.city, listing.pin_code].filter(Boolean).join(', ');
                  if (!q) return null;
                  return <div className="mt-3"><MapPreview query={q} height={180} /></div>;
                })()}

                {/* Owner: phone privacy toggle */}
                {isOwner && (
                  <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
                    <span className="text-[11px] text-muted-foreground inline-flex items-center gap-1.5">
                      <Phone className="w-3 h-3" /> Hide phone publicly
                    </span>
                    <Switch
                      checked={!!hideContact}
                      onCheckedChange={(v) => privacyToggle.mutate({ field: 'hide_contact', value: v })}
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Seller — enriched */}
          {owner && (
            <Card className="border-0 shadow-xs">
              <CardContent className="p-4">
                <button
                  onClick={() => owner.username && navigate(`/u/${owner.username}`)}
                  className="w-full flex items-center gap-3 text-left"
                >
                  <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center overflow-hidden shrink-0">
                    {owner.avatar_url ? (
                      <img src={owner.avatar_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-base font-bold text-accent">{(owner.display_name || '?').charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Posted by</p>
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-semibold text-foreground truncate">{owner.display_name || owner.username || 'Anonymous'}</p>
                      {(owner as any).is_verified && <Sparkles className="w-3 h-3 text-accent" />}
                    </div>
                    {owner.username && <p className="text-[11px] text-muted-foreground">@{owner.username}{owner.city ? ` · ${owner.city}` : ''}</p>}
                  </div>
                </button>

                {/* Bio */}
                {owner.bio && (
                  <p className="text-xs text-foreground mt-3 whitespace-pre-wrap leading-relaxed">{owner.bio}</p>
                )}

                {/* Stats chips */}
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {(ownerStats?.activeListings ?? 0) > 0 && (
                    <Badge variant="secondary" className="text-[10px]">{ownerStats!.activeListings} active listing{ownerStats!.activeListings > 1 ? 's' : ''}</Badge>
                  )}
                  {((owner as any).study_sessions ?? 0) > 0 && (
                    <Badge variant="secondary" className="text-[10px] gap-1 inline-flex items-center"><Flame className="w-3 h-3 text-orange-500" /> {(owner as any).study_sessions} study sessions</Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Quick request bar — non-owner only */}
          {!isOwner && (
            <Card className="border-0 shadow-xs">
              <CardContent className="p-4 space-y-2.5">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Quick request</p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_MESSAGES.map((q) => (
                    <button
                      key={q}
                      onClick={() => setQuickMsg(q)}
                      className={`text-[11px] px-2.5 py-1 rounded-full border transition ${
                        quickMsg === q ? 'border-accent bg-accent/10 text-accent' : 'border-border text-muted-foreground hover:border-accent/40'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
                <Textarea
                  value={quickMsg}
                  onChange={(e) => setQuickMsg(e.target.value)}
                  className="text-sm min-h-[70px]"
                  placeholder="Write your message…"
                  maxLength={500}
                />
                <Button onClick={sendQuickRequest} disabled={sending || !quickMsg.trim()} className="w-full gap-1.5" size="sm">
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Send & Open Chat
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Sticky bottom CTA bar — non-owner only */}
      {!isOwner && (
        <div className="fixed bottom-0 left-0 right-0 z-30 bg-background/95 backdrop-blur-sm border-t border-border px-4 py-3">
          <div className="max-w-lg mx-auto grid grid-cols-2 gap-2">
            <Button onClick={openChat} className="h-12 gap-1.5 font-semibold">
              <MessageCircle className="w-4 h-4" /> Chat Now
            </Button>
            <Button onClick={share} variant="outline" className="h-12 gap-1.5 font-semibold">
              <Share2 className="w-4 h-4" /> Share Now
            </Button>
          </div>
        </div>
      )}

      {/* Fullscreen lightbox */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-3xl bg-background/95 p-0 border-0">
          {photos.length > 0 && (
            <Carousel opts={{ startIndex: lightboxIndex }}>
              <CarouselContent>
                {photos.map((p, i) => (
                  <CarouselItem key={i} className="flex items-center justify-center">
                    <LazyImage
                      src={p}
                      alt={`${listing.title} ${i + 1}`}
                      className="h-[80vh] w-full"
                      imgClassName="object-contain rounded-lg"
                      sizes="90vw"
                    />
                  </CarouselItem>
                ))}
              </CarouselContent>
              {photos.length > 1 && <><CarouselPrevious className="left-4" /><CarouselNext className="right-4" /></>}
            </Carousel>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ListingDetail;
