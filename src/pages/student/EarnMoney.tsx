import { useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
// Tabs removed in favour of horizontal category chips
import { Textarea } from '@/components/ui/textarea';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import StudentBottomNav from '@/components/StudentBottomNav';
import LazyImage from '@/components/LazyImage';
import { ArrowLeft, ExternalLink, AlertTriangle, Coins, Star, Send } from 'lucide-react';
import { toast } from 'sonner';

interface EarnApp {
  id: string;
  name: string;
  logo_url: string | null;
  description: string | null;
  play_store_link: string | null;
  category: string;
  tags: string[];
  meta_info: string | null;
}

interface Review {
  id: string;
  app_id: string;
  user_id: string;
  rating: number;
  review_text: string | null;
  created_at: string;
}

const EarnMoney = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('all');
  const [show18Warning, setShow18Warning] = useState(false);
  const [confirmed18, setConfirmed18] = useState(false);
  const [reviewApp, setReviewApp] = useState<EarnApp | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');

  const { data: apps = [], isLoading } = useQuery({
    queryKey: ['earn-apps'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('earn_apps')
        .select('id, name, logo_url, description, play_store_link, category, tags, meta_info')
        .eq('is_active', true)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as EarnApp[];
    },
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['earn-app-reviews'],
    queryFn: async () => {
      const { data } = await supabase.from('earn_app_reviews').select('*');
      return (data || []) as Review[];
    },
  });

  const submitReview = useMutation({
    mutationFn: async () => {
      if (!user || !reviewApp) return;
      // Check if user already reviewed
      const existing = reviews.find(r => r.app_id === reviewApp.id && r.user_id === user.id);
      if (existing) {
        await supabase.from('earn_app_reviews').update({
          rating: reviewRating,
          review_text: reviewText || null,
        } as any).eq('id', existing.id);
      } else {
        await supabase.from('earn_app_reviews').insert({
          app_id: reviewApp.id,
          user_id: user.id,
          rating: reviewRating,
          review_text: reviewText || null,
        } as any);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['earn-app-reviews'] });
      setReviewApp(null);
      setReviewText('');
      setReviewRating(5);
      toast.success('Review submitted!');
    },
  });

  const isAdult = (a: EarnApp) => (a.tags || []).includes('18+') || a.category === '18+';
  const getPlatform = (a: EarnApp) => {
    const t = (a.tags || []).find(x => x.startsWith('platform:'));
    return t ? t.slice('platform:'.length) : '';
  };

  const filteredApps = activeTab === 'all'
    ? apps.filter(a => confirmed18 || !isAdult(a))
    : activeTab === '18+'
      ? apps.filter(isAdult)
      : apps.filter(a => a.category === activeTab && (confirmed18 || !isAdult(a)));

  const handleTabChange = (value: string) => {
    if (value === '18+' && !confirmed18) {
      setShow18Warning(true);
      return;
    }
    setActiveTab(value);
  };

  const getAppReviews = (appId: string) => reviews.filter(r => r.app_id === appId);
  const getAvgRating = (appId: string) => {
    const appReviews = getAppReviews(appId);
    if (!appReviews.length) return 0;
    return appReviews.reduce((sum, r) => sum + r.rating, 0) / appReviews.length;
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-lg border-b border-border px-4 py-3">
        <div className="flex items-center gap-3 max-w-lg mx-auto">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-base font-bold text-foreground flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-accent" /> Earning
            </h1>
            <p className="text-[10px] text-muted-foreground">Tools & apps to earn rewards</p>
          </div>
        </div>
      </div>

      <div className="px-4 mt-4 max-w-lg mx-auto">
        {/* Featured strip — quick-launch icons (app-store style) */}
        {!isLoading && apps.length > 0 && (
          <div className="mb-4 -mx-4 px-4">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs font-semibold text-foreground">Featured apps</h2>
              <button onClick={() => setActiveTab('all')} className="text-[10px] text-accent font-medium">View all</button>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1 -mx-1 px-1 snap-x">
              {apps.filter(a => confirmed18 || !isAdult(a)).slice(0, 12).map(app => (
                <button
                  key={app.id}
                  onClick={() => app.play_store_link && window.open(app.play_store_link, '_blank')}
                  className="snap-start flex flex-col items-center gap-1 w-16 shrink-0"
                >
                  <div className="w-14 h-14 rounded-2xl overflow-hidden bg-muted border border-border">
                    {app.logo_url ? (
                      <LazyImage src={app.logo_url} alt={app.name} className="w-14 h-14" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-lg font-bold text-muted-foreground">{app.name.charAt(0)}</div>
                    )}
                  </div>
                  <p className="text-[10px] font-medium text-foreground line-clamp-1 w-full text-center">{app.name}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Browse by category — horizontal chips */}
        <div className="mb-3">
          <h2 className="text-xs font-semibold text-foreground mb-2">Browse by category</h2>
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
            {[
              { v: 'all',        l: 'All' },
              { v: 'finance',    l: 'Finance' },
              { v: 'survey',     l: 'Survey' },
              { v: 'gaming',     l: 'Gaming' },
              { v: 'skill',      l: 'Skill' },
              { v: 'sports',     l: 'Sports' },
              { v: 'cashback',   l: 'Cashback' },
              { v: 'microtasks', l: 'Microtasks' },
              { v: 'freelance',  l: 'Freelance' },
              { v: 'other',      l: 'Other' },
              { v: '18+',        l: '18+' },
            ].map(c => (
              <button
                key={c.v}
                onClick={() => handleTabChange(c.v)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  activeTab === c.v
                    ? 'bg-accent text-accent-foreground border-accent'
                    : 'bg-card text-foreground border-border hover:bg-muted'
                }`}
              >
                {c.l}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />
            ))
          ) : filteredApps.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-8">No apps available yet</p>
          ) : (
            filteredApps.map(app => {
              const avg = getAvgRating(app.id);
              const count = getAppReviews(app.id).length;
              const platform = getPlatform(app);
              const adult = isAdult(app);
              const catLabel = app.category ? app.category.charAt(0).toUpperCase() + app.category.slice(1) : '';
              return (
                <Card key={app.id} className="overflow-hidden border border-border bg-card rounded-2xl shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all">
                  <CardContent className="p-3">
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-muted border border-border/50">
                        {app.logo_url ? (
                          <LazyImage src={app.logo_url} alt={app.name} className="w-14 h-14 rounded-xl" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-muted-foreground">
                            {app.name.charAt(0)}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-semibold text-foreground truncate">{app.name}</h3>
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{app.description || 'Install and earn rewards'}</p>
                        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                          {catLabel && catLabel !== '18+' && (
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-accent/40 text-accent">{catLabel}</Badge>
                          )}
                          {platform && (
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                              {platform === 'browser' ? '🌐 Browser' : platform === 'app' ? '📱 App' : '🌐📱 Both'}
                            </Badge>
                          )}
                          {adult && (
                            <Badge className="text-[10px] px-1.5 py-0 bg-destructive text-destructive-foreground">18+</Badge>
                          )}
                          {app.tags?.filter(t => t !== '18+' && !t.startsWith('platform:')).slice(0, 2).map(tag => (
                            <Badge key={tag} variant="secondary" className="text-[10px] px-1.5 py-0">{tag}</Badge>
                          ))}
                        </div>
                      </div>
                      {app.play_store_link && (
                        <Button size="sm" variant="default" className="shrink-0 text-xs"
                          onClick={() => window.open(app.play_store_link!, '_blank')}>
                          <ExternalLink className="w-3 h-3 mr-1" /> Open
                        </Button>
                      )}
                    </div>
                    {/* Rating & Review row */}
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/50">
                      <div className="flex items-center gap-1">
                        {avg > 0 ? (
                          <>
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star key={i} className={`w-3 h-3 ${i < Math.round(avg) ? 'text-yellow-500 fill-yellow-500' : 'text-muted-foreground/30'}`} />
                            ))}
                            <span className="text-[10px] text-muted-foreground ml-1">{avg.toFixed(1)} ({count})</span>
                          </>
                        ) : (
                          <span className="text-[10px] text-muted-foreground">No reviews yet</span>
                        )}
                      </div>
                      <Button size="sm" variant="ghost" className="text-[10px] h-6 px-2"
                        onClick={() => {
                          const existing = reviews.find(r => r.app_id === app.id && r.user_id === user?.id);
                          if (existing) {
                            setReviewRating(existing.rating);
                            setReviewText(existing.review_text || '');
                          }
                          setReviewApp(app);
                        }}>
                        <Star className="w-3 h-3 mr-1" /> Review
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>


        {/* Referral section */}
        <Card className="mt-6 border-accent/20 bg-accent/5">
          <CardContent className="p-4 text-center">
            <h3 className="text-sm font-semibold text-foreground">💰 Refer & Earn</h3>
            <p className="text-xs text-muted-foreground mt-1">
              Share your referral code from your profile to earn bonus rewards when friends join!
            </p>
            <Button size="sm" variant="outline" className="mt-3" onClick={() => navigate('/student/profile')}>
              View Referral Code
            </Button>
          </CardContent>
        </Card>

        {/* Chill character — relax CTA at the bottom */}
        <div className="mt-8 flex flex-col items-center text-center">
          <svg viewBox="0 0 200 110" className="w-40 h-24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <ellipse cx="100" cy="98" rx="80" ry="6" fill="hsl(var(--muted))" />
            {/* bed */}
            <rect x="25" y="70" width="150" height="22" rx="4" fill="hsl(var(--accent) / 0.25)" />
            <rect x="25" y="65" width="40" height="10" rx="3" fill="hsl(var(--accent) / 0.5)" />
            {/* body */}
            <rect x="55" y="55" width="110" height="18" rx="9" fill="hsl(var(--primary) / 0.85)" />
            {/* head */}
            <circle cx="65" cy="58" r="11" fill="#f5d0a9" />
            {/* eyes (closed) */}
            <path d="M61 57 q2 -2 4 0" stroke="#333" strokeWidth="1.2" fill="none" strokeLinecap="round" />
            <path d="M68 57 q2 -2 4 0" stroke="#333" strokeWidth="1.2" fill="none" strokeLinecap="round" />
            {/* smile */}
            <path d="M62 62 q3 2 6 0" stroke="#333" strokeWidth="1.2" fill="none" strokeLinecap="round" />
            {/* zzz */}
            <text x="80" y="42" fill="hsl(var(--muted-foreground))" fontSize="10" fontWeight="700">z</text>
            <text x="88" y="36" fill="hsl(var(--muted-foreground))" fontSize="12" fontWeight="700">Z</text>
            <text x="98" y="28" fill="hsl(var(--muted-foreground))" fontSize="14" fontWeight="700">Z</text>
          </svg>
          <p className="text-xs text-muted-foreground italic mt-1">Chill & enjoy yourself ✨ — you're using Navadhyay 💙</p>

        </div>

      </div>

      {/* Review Dialog */}
      <Dialog open={!!reviewApp} onOpenChange={open => !open && setReviewApp(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm">Review {reviewApp?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <button key={i} onClick={() => setReviewRating(i + 1)}>
                  <Star className={`w-7 h-7 transition-colors ${i < reviewRating ? 'text-yellow-500 fill-yellow-500' : 'text-muted-foreground/30'}`} />
                </button>
              ))}
            </div>
            <Textarea placeholder="Write your review (optional)..." value={reviewText} onChange={e => setReviewText(e.target.value)} rows={3} />
            <Button className="w-full gap-2" onClick={() => submitReview.mutate()} disabled={submitReview.isPending}>
              <Send className="w-4 h-4" /> Submit Review
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 18+ Warning Dialog */}
      <AlertDialog open={show18Warning} onOpenChange={setShow18Warning}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-destructive" /> 18+ Content Warning
            </AlertDialogTitle>
            <AlertDialogDescription>
              This section is only for users aged 18 and above. These apps may involve risk.
              <span className="block mt-2 font-medium text-destructive">Too risky — play at your own risk!</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Go Back</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { setConfirmed18(true); setActiveTab('18+'); }}
            >
              I'm 18+, Continue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <StudentBottomNav />
    </div>
  );
};

export default EarnMoney;
