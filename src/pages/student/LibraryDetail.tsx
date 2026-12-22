import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from '@/lib/router-compat';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import StudentBottomNav from '@/components/StudentBottomNav';
import MapPreview from '@/components/maps/MapPreview';
import LazyImage from '@/components/LazyImage';
import UsernameLabel from '@/components/UsernameLabel';
import VerifiedBadge from '@/components/VerifiedBadge';
import {
  ArrowLeft, MapPin, Clock, IndianRupee, Armchair, Loader2, CheckCircle,
  Navigation, Star, MessageCircle, Share2, Heart, ChevronDown, ChevronUp, BookOpen,
} from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { LIBRARY_COLUMNS } from '@/lib/dbColumns';

const LibraryDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showInquiry, setShowInquiry] = useState(false);
  const [inquiryForm, setInquiryForm] = useState({ name: '', phone: '', address: '', shift: 'morning', message: '' });
  const [reviewTab, setReviewTab] = useState<'app' | 'google'>('app');
  const [reviewForm, setReviewForm] = useState({ rating: 5, text: '' });
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [ratingFilter, setRatingFilter] = useState<number | null>(null);
  const [aboutExpanded, setAboutExpanded] = useState(false);

  useEffect(() => { if (id) (supabase as any).rpc('increment_place_views', { _kind: 'library', _id: id }); }, [id]);

  const { data: library, isLoading } = useQuery({
    queryKey: ['library-detail', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('libraries').select(LIBRARY_COLUMNS).eq('id', id!).single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const { data: membership } = useQuery({
    queryKey: ['my-membership', id, user?.id],
    queryFn: async () => {
      const { data } = await supabase.from('student_memberships').select('*')
        .eq('library_id', id!).eq('student_user_id', user!.id).maybeSingle();
      return data;
    },
    enabled: !!id && !!user,
  });

  const { data: seatInfo } = useQuery({
    queryKey: ['library-seats', id],
    queryFn: async () => {
      const { data } = await supabase.from('seats').select('is_occupied').eq('library_id', id!);
      const total = data?.length ?? 0;
      const available = data?.filter(s => !s.is_occupied).length ?? 0;
      return { total, available };
    },
    enabled: !!id,
  });

  const { data: memberCount } = useQuery({
    queryKey: ['library-member-count', id],
    queryFn: async () => {
      const { count } = await supabase.from('members').select('id', { count: 'exact', head: true })
        .eq('library_id', id!).eq('status', 'active');
      return count ?? 0;
    },
    enabled: !!id,
  });

  const { data: reviews } = useQuery({
    queryKey: ['library-reviews', id, ratingFilter],
    queryFn: async () => {
      let q = supabase.from('reviews').select('*').eq('library_id', id!).order('created_at', { ascending: false });
      if (ratingFilter) q = q.eq('rating', ratingFilter);
      const { data } = await q;
      if (data && data.length > 0) {
        const userIds = [...new Set(data.map((r: any) => r.user_id))];
        const { data: profiles } = await supabase.from('profiles_public').select('user_id, display_name, username, avatar_url').in('user_id', userIds);
        const profileMap: Record<string, { name: string; username: string | null; avatar: string | null }> = {};
        profiles?.forEach((p: any) => { profileMap[p.user_id] = { name: p.display_name || 'Student', username: p.username || null, avatar: p.avatar_url || null }; });
        return data.map((r: any) => ({
          ...r,
          display_name: profileMap[r.user_id]?.name || 'Student',
          username: profileMap[r.user_id]?.username || null,
          avatar_url: profileMap[r.user_id]?.avatar || null,
        }));
      }
      return data || [];
    },
    enabled: !!id,
  });

  // Aggregate ratings (unfiltered)
  const { data: allReviews } = useQuery({
    queryKey: ['library-reviews-all', id],
    queryFn: async () => {
      const { data } = await supabase.from('reviews').select('rating').eq('library_id', id!);
      return data || [];
    },
    enabled: !!id,
  });

  const ratingStats = useMemo(() => {
    const list = allReviews || [];
    const total = list.length;
    const avg = total > 0 ? (list.reduce((s, r: any) => s + r.rating, 0) / total) : 0;
    const buckets = [5, 4, 3, 2, 1].map((star) => {
      const count = list.filter((r: any) => r.rating === star).length;
      return { star, count, pct: total > 0 ? (count / total) * 100 : 0 };
    });
    return { total, avg, buckets };
  }, [allReviews]);

  const registerMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('student_memberships').insert({
        student_user_id: user!.id, library_id: id!,
        shift_name: inquiryForm.shift || null,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-membership'] });
      toast.success('Membership requested! Wait for admin approval.');
      setShowInquiry(false);
    },
    onError: (err: any) => toast.error(err.message),
  });

  const libShifts: { name: string; start?: string; end?: string }[] = Array.isArray((library as any)?.shifts)
    ? (library as any).shifts
    : [];

  const submitReview = async () => {
    if (!user || !id) return;
    const { error } = await supabase.from('reviews').insert({
      library_id: id, user_id: user.id, rating: reviewForm.rating, text: reviewForm.text || null,
    } as any);
    if (error) { toast.error(error.message); return; }
    toast.success('Review posted!');
    setShowReviewForm(false);
    setReviewForm({ rating: 5, text: '' });
    queryClient.invalidateQueries({ queryKey: ['library-reviews'] });
    queryClient.invalidateQueries({ queryKey: ['library-reviews-all'] });
  };

  const handleShare = async () => {
    const url = window.location.href;
    const title = library?.name || 'Library';
    if (navigator.share) {
      try { await navigator.share({ title, url }); } catch { /* user cancelled */ }
    } else {
      navigator.clipboard.writeText(url);
      toast.success('Link copied!');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-accent" />
      </div>
    );
  }

  if (!library) return null;

  const lib: any = library;
  const logoUrl = lib.logo_url || (Array.isArray(lib.images) && lib.images[0]) || null;
  const screenshots: string[] = Array.isArray(lib.images) ? lib.images : [];
  const aboutText = lib.about || lib.description || '';
  const isVerified = !!lib.is_verified;
  const mapsQuery = [lib.name, lib.address, lib.city, lib.pin_code].filter(Boolean).join(', ');
  const googleSearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`;

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Sticky top bar */}
      <header className="sticky top-0 z-30 bg-background/90 backdrop-blur-lg border-b border-border">
        <div className="max-w-lg mx-auto px-3 py-2.5 flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="flex-1 font-semibold text-foreground truncate text-sm">{lib.name}</h1>
          <Button variant="ghost" size="icon" onClick={handleShare}>
            <Share2 className="w-5 h-5" />
          </Button>
        </div>
      </header>

      <div className="max-w-lg mx-auto px-4 pt-5">
        {/* Play Store style header */}
        <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-start gap-4">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center overflow-hidden shrink-0 shadow-md">
              {logoUrl ? (
                <img src={logoUrl} alt={lib.name} className="w-full h-full object-cover" />
              ) : (
                <BookOpen className="w-9 h-9 text-primary-foreground" />
              )}
            </div>
            <div className="flex-1 min-w-0 pt-1">
              <h2 className="text-xl font-bold text-foreground leading-tight">{lib.name}</h2>
              <div className="flex items-center gap-1.5 mt-0.5 text-xs text-accent font-medium">
                <span className="truncate capitalize">{lib.business_type || 'library'}</span>
                {isVerified && <VerifiedBadge verified iconOnly />}
              </div>
              {lib.description && (
                <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{lib.description}</p>
              )}
            </div>
          </div>

          {/* Stat strip — Play Store: rating · members · seats */}
          <div className="flex items-center justify-around mt-4 py-2 border-y border-border">
            <div className="flex flex-col items-center gap-0.5">
              <div className="flex items-center gap-1">
                <span className="text-sm font-bold text-foreground">{ratingStats.total > 0 ? ratingStats.avg.toFixed(1) : '—'}</span>
                <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
              </div>
              <span className="text-[10px] text-muted-foreground">{ratingStats.total} reviews</span>
            </div>
            <div className="w-px h-8 bg-border" />
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-sm font-bold text-foreground">{memberCount ?? 0}</span>
              <span className="text-[10px] text-muted-foreground">Members</span>
            </div>
            <div className="w-px h-8 bg-border" />
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-sm font-bold text-foreground">
                {seatInfo ? `${seatInfo.available}/${seatInfo.total}` : '—'}
              </span>
              <span className="text-[10px] text-muted-foreground">Seats free</span>
            </div>
          </div>

          {/* Primary CTA */}
          <div className="flex items-center gap-2 mt-4">
            {membership ? (
              <div className="flex-1 flex items-center gap-2 px-4 py-3 rounded-xl bg-accent/10 text-accent">
                <CheckCircle className="w-5 h-5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold capitalize truncate">Membership {membership.status}</p>
                  <p className="text-[10px] text-muted-foreground truncate">#{membership.unique_code}</p>
                </div>
                <Badge variant="secondary" className="capitalize text-[10px]">{membership.status}</Badge>
              </div>
            ) : (
              <Button variant="book" className="flex-1 h-11 font-semibold" onClick={() => setShowInquiry(true)}>
                Join Library
              </Button>
            )}
            <Button variant="outline" size="icon" className="h-11 w-11 shrink-0" onClick={handleShare}>
              <Share2 className="w-4 h-4" />
            </Button>
          </div>
        </motion.section>

        {/* About this library — 3-line clamp with Read more */}
        {aboutText && (
          <section className="mt-6">
            <h3 className="text-sm font-bold text-foreground mb-2">About this library</h3>
            <p className={`text-sm text-muted-foreground leading-relaxed whitespace-pre-line ${aboutExpanded ? '' : 'line-clamp-3'}`}>
              {aboutText}
            </p>
            {aboutText.length > 140 && (
              <button
                onClick={() => setAboutExpanded(!aboutExpanded)}
                className="mt-1.5 text-xs font-semibold text-accent flex items-center gap-0.5 hover:underline"
              >
                {aboutExpanded ? <>Show less <ChevronUp className="w-3.5 h-3.5" /></> : <>Read more <ChevronDown className="w-3.5 h-3.5" /></>}
              </button>
            )}

            {/* Quick info chips */}
            <div className="flex flex-wrap gap-2 mt-3">
              {lib.opening_time && lib.closing_time && (
                <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-muted text-foreground">
                  <Clock className="w-3 h-3" />
                  {String(lib.opening_time).slice(0, 5)} – {String(lib.closing_time).slice(0, 5)}
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-muted text-foreground">
                <IndianRupee className="w-3 h-3" />
                {lib.pricing_model === 'hourly' ? `${lib.hourly_rate}/hr` : `${lib.monthly_rate}/mo`}
              </span>
              {seatInfo && (
                <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-muted text-foreground">
                  <Armchair className="w-3 h-3" />
                  {seatInfo.total} seats
                </span>
              )}
            </div>
          </section>
        )}

        {/* Screenshots carousel */}
        {screenshots.length > 0 && (
          <section className="mt-6">
            <h3 className="text-sm font-bold text-foreground mb-2">Photos</h3>
            <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory -mx-4 px-4">
              {screenshots.map((src, idx) => (
                <div key={idx} className="snap-start shrink-0 w-44 aspect-[9/16] rounded-2xl overflow-hidden border border-border bg-muted">
                  <LazyImage src={src} alt={`${lib.name} photo ${idx + 1}`} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Ratings & reviews — Play Store style breakdown */}
        <section className="mt-6">
          <h3 className="text-sm font-bold text-foreground mb-3">Ratings & reviews</h3>

          {ratingStats.total > 0 ? (
            <div className="flex items-start gap-5 mb-4">
              <div className="text-center">
                <div className="text-4xl font-black text-foreground leading-none">{ratingStats.avg.toFixed(1)}</div>
                <div className="flex gap-0.5 mt-1 justify-center">
                  {[1, 2, 3, 4, 5].map(s => (
                    <Star key={s} className={`w-3 h-3 ${s <= Math.round(ratingStats.avg) ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/30'}`} />
                  ))}
                </div>
                <div className="text-[10px] text-muted-foreground mt-1">{ratingStats.total}</div>
              </div>
              <div className="flex-1 space-y-1">
                {ratingStats.buckets.map(({ star, pct }) => (
                  <div key={star} className="flex items-center gap-2">
                    <span className="text-[10px] text-muted-foreground w-2">{star}</span>
                    <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-accent rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground mb-4">No ratings yet — be the first to review.</p>
          )}

          {/* App / Google reviews tabs */}
          <div className="flex rounded-xl bg-muted p-1 gap-1 mb-3">
            <button onClick={() => setReviewTab('app')}
              className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${reviewTab === 'app' ? 'bg-card shadow-xs text-foreground' : 'text-muted-foreground'}`}>
              ⭐ App Reviews
            </button>
            <button onClick={() => setReviewTab('google')}
              className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${reviewTab === 'google' ? 'bg-card shadow-xs text-foreground' : 'text-muted-foreground'}`}>
              🌐 Google Reviews
            </button>
          </div>

          {reviewTab === 'app' ? (
            <>
              <div className="flex gap-2 mb-3 overflow-x-auto pb-1">
                {[null, 5, 4, 3, 2, 1].map(r => (
                  <button key={r ?? 'all'} onClick={() => setRatingFilter(r)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${ratingFilter === r ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'}`}>
                    {r === null ? 'All' : `${r} ⭐`}
                  </button>
                ))}
              </div>

              {membership?.status === 'approved' && (
                <Button variant="outline" size="sm" className="mb-3 gap-1" onClick={() => setShowReviewForm(!showReviewForm)}>
                  <MessageCircle className="w-3 h-3" /> Write a review
                </Button>
              )}

              {showReviewForm && (
                <Card className="border-0 shadow-xs mb-4">
                  <CardContent className="p-4 space-y-3">
                    <div>
                      <Label className="text-xs">Rating</Label>
                      <div className="flex gap-1 mt-1">
                        {[1, 2, 3, 4, 5].map(s => (
                          <button key={s} onClick={() => setReviewForm({ ...reviewForm, rating: s })}>
                            <Star className={`w-6 h-6 ${s <= reviewForm.rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'}`} />
                          </button>
                        ))}
                      </div>
                    </div>
                    <Textarea placeholder="Share your experience..." value={reviewForm.text} onChange={e => setReviewForm({ ...reviewForm, text: e.target.value })} rows={2} />
                    <Button size="sm" onClick={submitReview}>Submit Review</Button>
                  </CardContent>
                </Card>
              )}

              {reviews && reviews.length > 0 ? (
                <div className="space-y-3">
                  {reviews.map((r: any) => (
                    <div key={r.id} className="flex gap-3 py-3 border-b border-border last:border-0">
                      <div className="w-9 h-9 rounded-full bg-muted overflow-hidden shrink-0 flex items-center justify-center">
                        {r.avatar_url ? (
                          <img src={r.avatar_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-xs font-semibold text-muted-foreground">{r.display_name?.[0]?.toUpperCase() || 'S'}</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{r.display_name}</p>
                            <UsernameLabel username={r.username} />
                          </div>
                          <span className="text-[10px] text-muted-foreground shrink-0">{new Date(r.created_at).toLocaleDateString('en-IN')}</span>
                        </div>
                        <div className="flex gap-0.5 my-1">
                          {[1, 2, 3, 4, 5].map(s => (
                            <Star key={s} className={`w-3 h-3 ${s <= r.rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/30'}`} />
                          ))}
                        </div>
                        {r.text && <p className="text-sm text-muted-foreground leading-relaxed">{r.text}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-6">No reviews yet.</p>
              )}
            </>
          ) : (
            <Card className="border-0 shadow-xs">
              <CardContent className="p-5 text-center space-y-3">
                <p className="text-sm text-muted-foreground">See what others are saying on Google</p>
                <a href={lib.google_maps_link || googleSearchUrl} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" className="gap-2">
                    <Star className="w-4 h-4" /> View Google Reviews
                  </Button>
                </a>
              </CardContent>
            </Card>
          )}
        </section>

        {/* Location — live Google Maps embed */}
        {mapsQuery && (
          <section className="mt-6">
            <h3 className="text-sm font-bold text-foreground mb-2">Location</h3>
            {lib.address && (
              <div className="flex items-start gap-2 text-sm text-muted-foreground mb-2">
                <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{[lib.address, lib.city, lib.pin_code].filter(Boolean).join(', ')}</span>
              </div>
            )}
            <MapPreview query={mapsQuery} height={220} showOpenButton />
            <a
              href={googleSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-accent/10 text-accent text-sm font-semibold hover:bg-accent/20 transition-colors"
            >
              <Star className="w-4 h-4" /> See Google Reviews
            </a>
            {lib.google_maps_link && (
              <a href={lib.google_maps_link} target="_blank" rel="noopener noreferrer"
                className="mt-2 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-muted text-foreground text-sm font-medium hover:bg-muted/70 transition-colors">
                <Navigation className="w-4 h-4" /> Get Directions
              </a>
            )}
          </section>
        )}
      </div>

      {/* Inquiry / Registration Dialog */}
      <Dialog open={showInquiry} onOpenChange={setShowInquiry}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Register at {lib.name}</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div><Label className="text-xs">Full Name</Label><Input value={inquiryForm.name} onChange={e => setInquiryForm({ ...inquiryForm, name: e.target.value })} placeholder="Your name" className="mt-1" /></div>
            <div><Label className="text-xs">Phone Number</Label><Input value={inquiryForm.phone} onChange={e => setInquiryForm({ ...inquiryForm, phone: e.target.value })} placeholder="Phone number" className="mt-1" type="tel" /></div>
            <div><Label className="text-xs">Address</Label><Input value={inquiryForm.address} onChange={e => setInquiryForm({ ...inquiryForm, address: e.target.value })} placeholder="Your address" className="mt-1" /></div>
            <div>
              <Label className="text-xs">Preferred Shift / Batch</Label>
              <Select value={inquiryForm.shift} onValueChange={v => setInquiryForm({ ...inquiryForm, shift: v })}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Choose a shift" /></SelectTrigger>
                <SelectContent>
                  {libShifts.length > 0 ? (
                    libShifts.map((s, i) => (
                      <SelectItem key={i} value={s.name}>
                        {s.name}{s.start && s.end ? ` (${s.start} - ${s.end})` : ''}
                      </SelectItem>
                    ))
                  ) : (
                    <>
                      <SelectItem value="morning">Morning (6AM - 12PM)</SelectItem>
                      <SelectItem value="afternoon">Afternoon (12PM - 6PM)</SelectItem>
                      <SelectItem value="evening">Evening (6PM - 10PM)</SelectItem>
                      <SelectItem value="full_day">Full Day</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>
              {libShifts.length === 0 && (
                <p className="text-[10px] text-muted-foreground mt-1">This library hasn't configured custom shifts yet.</p>
              )}
            </div>
            <div><Label className="text-xs">Message (optional)</Label><Textarea value={inquiryForm.message} onChange={e => setInquiryForm({ ...inquiryForm, message: e.target.value })} placeholder="Any questions or notes..." className="mt-1" rows={2} /></div>
            <Button variant="book" className="w-full h-11" onClick={() => registerMutation.mutate()} disabled={registerMutation.isPending}>
              {registerMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Submit & Request Membership'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <StudentBottomNav />
    </div>
  );
};

export default LibraryDetail;
