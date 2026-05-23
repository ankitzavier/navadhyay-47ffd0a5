import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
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
import UsernameLabel from '@/components/UsernameLabel';
import { ArrowLeft, MapPin, Clock, IndianRupee, Armchair, Loader2, CheckCircle, Navigation, Star, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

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

  const { data: library, isLoading } = useQuery({
    queryKey: ['library-detail', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('libraries').select('*').eq('id', id!).single();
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

  const { data: reviews } = useQuery({
    queryKey: ['library-reviews', id, ratingFilter],
    queryFn: async () => {
      let q = supabase.from('reviews').select('*').eq('library_id', id!).order('created_at', { ascending: false });
      if (ratingFilter) q = q.eq('rating', ratingFilter);
      const { data } = await q;
      // Fetch profile names + usernames
      if (data && data.length > 0) {
        const userIds = [...new Set(data.map((r: any) => r.user_id))];
        const { data: profiles } = await supabase.from('profiles_public').select('user_id, display_name, username').in('user_id', userIds);
        const profileMap: Record<string, { name: string; username: string | null }> = {};
        profiles?.forEach((p: any) => { profileMap[p.user_id] = { name: p.display_name || 'Student', username: p.username || null }; });
        return data.map((r: any) => ({ ...r, display_name: profileMap[r.user_id]?.name || 'Student', username: profileMap[r.user_id]?.username || null }));
      }
      return data || [];
    },
    enabled: !!id,
  });

  const avgRating = reviews && reviews.length > 0
    ? (reviews.reduce((s: number, r: any) => s + r.rating, 0) / reviews.length).toFixed(1)
    : null;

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

  // Library-defined shifts (jsonb). Falls back to generic options.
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
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-accent" />
      </div>
    );
  }

  if (!library) return null;

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6 max-w-lg mx-auto">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="mb-4">
          <ArrowLeft className="w-5 h-5" />
        </Button>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-0 shadow-lg overflow-hidden">
            <div className="h-40 bg-gradient-to-br from-primary to-accent flex items-end p-5">
              <h1 className="text-2xl font-bold text-white">{library.name}</h1>
            </div>
            <CardContent className="p-5 space-y-4">
              {library.address && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="w-4 h-4" /><span>{library.address}</span>
                </div>
              )}

              {/* Live Google Maps preview (Embed API) */}
              {(library.address || library.city) && (
                <MapPreview
                  query={[library.name, library.address, library.city, (library as any).pin_code]
                    .filter(Boolean)
                    .join(', ')}
                  height={180}
                />
              )}

              {/* Custom directions link (admin-provided) */}
              {library.google_maps_link && (
                <a href={library.google_maps_link} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent/10 text-accent text-sm font-medium hover:bg-accent/20 transition-colors w-fit">
                  <Navigation className="w-4 h-4" /> Get Directions
                </a>
              )}

              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                {library.opening_time && library.closing_time && (
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    <span>{String(library.opening_time).slice(0, 5)} - {String(library.closing_time).slice(0, 5)}</span>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <IndianRupee className="w-4 h-4" />
                  <span>{library.pricing_model === 'hourly' ? `₹${library.hourly_rate}/hr` : `₹${library.monthly_rate}/mo`}</span>
                </div>
              </div>

              {seatInfo && (
                <div className="flex items-center gap-2">
                  <Armchair className="w-4 h-4 text-accent" />
                  <span className="text-sm font-medium">{seatInfo.available} / {seatInfo.total} seats available</span>
                </div>
              )}

              {avgRating && (
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  <span className="text-sm font-semibold">{avgRating}</span>
                  <span className="text-xs text-muted-foreground">({reviews?.length} reviews)</span>
                </div>
              )}

              <div className="pt-3 border-t border-border">
                {membership ? (
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-accent/5">
                    <CheckCircle className="w-5 h-5 text-accent" />
                    <div>
                      <p className="font-medium text-foreground">Membership {membership.status}</p>
                      <p className="text-xs text-muted-foreground">Code: #{membership.unique_code}</p>
                    </div>
                    <Badge variant="secondary" className="ml-auto">{membership.status}</Badge>
                  </div>
                ) : (
                  <Button className="w-full h-12" onClick={() => setShowInquiry(true)}>
                    Register for Membership
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Reviews Section */}
        <div className="mt-6">
          <h2 className="text-lg font-bold text-foreground mb-3">Reviews</h2>

          {/* Review Tabs */}
          <div className="flex rounded-xl bg-muted p-1 gap-1 mb-4">
            <button onClick={() => setReviewTab('app')}
              className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${reviewTab === 'app' ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground'}`}>
              ⭐ App Reviews
            </button>
            <button onClick={() => setReviewTab('google')}
              className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${reviewTab === 'google' ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground'}`}>
              🌐 Google Reviews
            </button>
          </div>

          {reviewTab === 'app' ? (
            <>
              {/* Rating Filter */}
              <div className="flex gap-2 mb-3 overflow-x-auto pb-1">
                {[null, 5, 4, 3, 2, 1].map(r => (
                  <button key={r ?? 'all'} onClick={() => setRatingFilter(r)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${ratingFilter === r ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'}`}>
                    {r === null ? 'All' : `${r} ⭐`}
                  </button>
                ))}
              </div>

              {/* Write Review Button */}
              {membership?.status === 'approved' && (
                <Button variant="outline" size="sm" className="mb-3 gap-1" onClick={() => setShowReviewForm(!showReviewForm)}>
                  <MessageCircle className="w-3 h-3" /> Write Review
                </Button>
              )}

              {showReviewForm && (
                <Card className="border-0 shadow-sm mb-4">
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

              {/* Reviews List */}
              {reviews && reviews.length > 0 ? (
                <div className="space-y-3">
                  {reviews.map((r: any) => (
                    <Card key={r.id} className="border-0 shadow-sm">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{r.display_name}</p>
                            <UsernameLabel username={r.username} />
                          </div>
                          <span className="text-[10px] text-muted-foreground shrink-0 ml-2">{new Date(r.created_at).toLocaleDateString('en-IN')}</span>
                        </div>
                        <div className="flex gap-0.5 mb-2">
                          {[1, 2, 3, 4, 5].map(s => (
                            <Star key={s} className={`w-3.5 h-3.5 ${s <= r.rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/30'}`} />
                          ))}
                        </div>
                        {r.text && <p className="text-sm text-muted-foreground">{r.text}</p>}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-6">No reviews yet. Be the first!</p>
              )}
            </>
          ) : (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-6 text-center">
                {library.google_maps_link ? (
                  <>
                    <p className="text-sm text-muted-foreground mb-3">See what others are saying on Google</p>
                    <a href={library.google_maps_link} target="_blank" rel="noopener noreferrer">
                      <Button variant="outline" className="gap-2">
                        <Navigation className="w-4 h-4" /> View on Google Maps
                      </Button>
                    </a>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">Google Maps link not available for this library</p>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Inquiry / Registration Dialog */}
        <Dialog open={showInquiry} onOpenChange={setShowInquiry}>
          <DialogContent className="max-w-sm">
            <DialogHeader><DialogTitle>Register at {library.name}</DialogTitle></DialogHeader>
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
              <Button className="w-full h-11" onClick={() => registerMutation.mutate()} disabled={registerMutation.isPending}>
                {registerMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Submit & Request Membership'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <StudentBottomNav />
    </div>
  );
};

export default LibraryDetail;
