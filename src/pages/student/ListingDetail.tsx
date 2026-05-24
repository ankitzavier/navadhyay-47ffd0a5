import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ArrowLeft, Share2, MoreVertical, MessageCircle, Phone, MapPin, Lock, Flag, Loader2, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import LazyImage from '@/components/LazyImage';
import MapPreview from '@/components/maps/MapPreview';

const typeLabels: Record<string, string> = {
  notes_books: '📚 Book / Notes',
  room_rent: '🪑 Room',
  home_tuition: '🎓 Tuition',
  coaching: '🏫 Coaching',
  find_partner: '🤝 Study partner',
  service: '🔧 Service',
};

const ListingDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [reporting, setReporting] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const { data: listing, isLoading } = useQuery({
    queryKey: ['listing-detail', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('listings').select('*').eq('id', id!).maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const { data: owner } = useQuery({
    queryKey: ['listing-owner', listing?.user_id],
    queryFn: async () => {
      const { data } = await supabase.from('profiles_public').select('display_name, username, avatar_url').eq('user_id', listing!.user_id).maybeSingle();
      return data;
    },
    enabled: !!listing?.user_id,
  });

  const photos: string[] = listing ? [
    ...(((listing as any).image_urls as string[]) || []),
    ...(listing.image_url && !(((listing as any).image_urls as string[])?.includes(listing.image_url)) ? [listing.image_url] : []),
  ].filter(Boolean) : [];

  // Dynamic OG / Twitter meta tags for share preview (must run before any early return)
  useEffect(() => {
    if (!listing) return;
    const prevTitle = document.title;
    const cleanDesc = (listing.description || `${typeLabels[listing.type] || 'Listing'} on Navadhyay`).slice(0, 160);
    // Branded OG card from edge function — gives WhatsApp/Twitter a 1200x630 preview
    const projectRef = (import.meta.env.VITE_SUPABASE_URL as string).replace('https://', '').split('.')[0];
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
  }, [listing, photos]);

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

  return (
    <div className="min-h-screen bg-background pb-10">
      {/* Top bar */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border px-3 py-2 flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
        <h1 className="text-sm font-semibold text-foreground flex-1 truncate">Listing</h1>
        <Button variant="ghost" size="icon" onClick={share}><Share2 className="w-4 h-4" /></Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreVertical className="w-4 h-4" /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={report} className="text-destructive"><Flag className="w-4 h-4 mr-2" /> Report listing</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="max-w-lg mx-auto">
        {/* Gallery */}
        {photos.length > 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {photos.length === 1 ? (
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
        ) : (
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
            <Badge variant="secondary" className="text-[10px] mb-2">{typeLabels[listing.type] || listing.type}</Badge>
            <h2 className="text-2xl font-bold text-foreground leading-tight">{listing.title}</h2>
            {(listing.price !== null && listing.price !== undefined) && (
              <p className="text-2xl font-bold text-accent mt-2">
                {Number(listing.price) === 0 ? 'Free 🎁' : `₹${listing.price}`}
              </p>
            )}
          </div>

          {/* Description */}
          {listing.description && (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Description</p>
                <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{listing.description}</p>
              </CardContent>
            </Card>
          )}

          {/* Location */}
          {(listing.area || listing.city || listing.pin_code || listing.address) && (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <MapPin className="w-3 h-3" /> Location
                </p>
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
                {/* Map — only when not privacy-hidden and coords / address available */}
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
              </CardContent>
            </Card>
          )}

          {/* Seller */}
          {owner && (
            <Card className="border-0 shadow-sm cursor-pointer" onClick={() => owner.username && navigate(`/u/${owner.username}`)}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center overflow-hidden">
                  {owner.avatar_url ? (
                    <img src={owner.avatar_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-sm font-bold text-accent">{(owner.display_name || '?').charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-muted-foreground">Posted by</p>
                  <p className="text-sm font-semibold text-foreground truncate">{owner.display_name || owner.username || 'Anonymous'}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Inline action buttons — below the listing content */}
          {!isOwner && (
            <div className="space-y-2 pt-2">
              <Button
                className="w-full gap-1.5 h-12 font-semibold"
                onClick={() => {
                  const prefill = encodeURIComponent(`Hi! Is "${listing.title}" still available?`);
                  navigate(`/student/chat-hub?to=${listing.user_id}&prefill=${prefill}`);
                }}
              >
                <MessageCircle className="w-4 h-4" /> Chat with seller
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  className="gap-1.5 h-11 font-semibold border-green-500/40 text-green-600 hover:bg-green-500/10"
                  onClick={() => {
                    const text = `Check this out on Navadhyay: ${listing.title}`;
                    window.open(`https://wa.me/?text=${encodeURIComponent(text + ' ' + window.location.href)}`, '_blank');
                  }}
                >
                  <Share2 className="w-4 h-4" /> WhatsApp
                </Button>
                <Button variant="outline" className="gap-1.5 h-11 font-semibold" onClick={share}>
                  <Share2 className="w-4 h-4" /> Share
                </Button>
              </div>
              {!hideContact && listing.contact && (
                <Button variant="outline" className="w-full h-11 gap-1.5 font-semibold" onClick={() => window.open(`tel:${listing.contact}`)}>
                  <Phone className="w-4 h-4" /> Call seller
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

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
