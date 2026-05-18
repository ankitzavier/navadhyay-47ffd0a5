import { useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import LazyImage from '@/components/LazyImage';
import { ArrowLeft, MessageCircle, MapPin, GraduationCap, BookOpen, Library as LibraryIcon, Share2, User } from 'lucide-react';
import { toast } from 'sonner';

export const userProfileQueryKey = (username: string) => ['user-profile', username.toLowerCase().replace(/^@/, '')];

export async function fetchUserProfile(username: string) {
  const clean = username.replace(/^@/, '');
  const { data: prof } = await supabase
    .from('profiles')
    .select('*')
    .ilike('username', clean)
    .maybeSingle();
  if (!prof) return { profile: null, library: null, listings: [] as any[] };

  const [{ data: libs }, { data: lst }] = await Promise.all([
    supabase.from('libraries').select('*').eq('admin_id', prof.user_id).limit(1),
    supabase.from('listings').select('*').eq('user_id', prof.user_id).order('created_at', { ascending: false }),
  ]);
  return { profile: prof, library: libs?.[0] || null, listings: (lst || []) as any[] };
}

const UserProfile = () => {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const listingsRef = useRef<HTMLDivElement>(null);

  const { data, isLoading } = useQuery({
    queryKey: userProfileQueryKey(username || ''),
    queryFn: () => fetchUserProfile(username || ''),
    enabled: !!username,
    staleTime: 2 * 60_000,
  });

  const profile = data?.profile;
  const library = data?.library;
  const listings = data?.listings || [];

  const isOwner = user?.id === profile?.user_id;
  const hideAddress = !!profile?.hide_address && !isOwner;
  const hidePersonal = !!profile?.hide_personal_details && !isOwner;

  const sendMessage = async () => {
    if (!user || !profile) return toast.error('Sign in first');
    if (user.id === profile.user_id) return toast.info('This is you');
    const { error } = await supabase.from('messages').insert({
      sender_id: user.id,
      receiver_id: profile.user_id,
      library_id: library?.id || null,
      text: `Hi @${profile.username || 'there'}!`,
    });
    if (error) return toast.error('Could not start chat');
    toast.success('Message sent');
    navigate(`/student/chat-hub?to=${profile.user_id}`);
  };

  const share = async () => {
    const url = `${window.location.origin}/u/${profile?.username}`;
    if (navigator.share) {
      try { await navigator.share({ title: profile?.display_name, url }); } catch {}
    } else {
      navigator.clipboard.writeText(url);
      toast.success('Link copied!');
    }
  };

  const scrollToListings = () => {
    listingsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (isLoading && !data) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <div className="max-w-lg mx-auto px-4 pt-6">
          <div className="flex items-center justify-between mb-6">
            <Skeleton className="h-9 w-9 rounded-full" />
            <Skeleton className="h-9 w-9 rounded-full" />
          </div>
          <Card className="border-0 shadow-md mb-4">
            <CardContent className="pt-6 text-center">
              <Skeleton className="w-24 h-24 rounded-full mx-auto mb-3" />
              <Skeleton className="h-5 w-40 mx-auto mb-2" />
              <Skeleton className="h-3 w-24 mx-auto mb-4" />
              <div className="grid grid-cols-3 gap-2 pt-4 border-t border-border">
                {[0,1,2].map(i => (
                  <div key={i} className="space-y-1">
                    <Skeleton className="h-5 w-8 mx-auto" />
                    <Skeleton className="h-3 w-12 mx-auto" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          <div className="space-y-2">
            {[0,1,2].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background px-4 pt-8 max-w-lg mx-auto">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
        <div className="text-center py-20">
          <User className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-foreground font-semibold">User not found</p>
          <p className="text-sm text-muted-foreground mt-1">@{username} doesn't exist</p>
        </div>
      </div>
    );
  }

  const showAddressBlock = !hideAddress && (profile.city || (profile.area || profile.mohalla));
  const showPersonalBlock = !hidePersonal && (profile.college_name || profile.course);

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="max-w-lg mx-auto px-4 pt-6">
        <div className="flex items-center justify-between mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <Button variant="ghost" size="icon" onClick={share}><Share2 className="w-5 h-5" /></Button>
        </div>

        <Card className="border-0 shadow-md mb-4">
          <CardContent className="pt-6 text-center">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="" loading="lazy" decoding="async" className="w-24 h-24 rounded-full object-cover mx-auto mb-3" />
            ) : (
              <div className="w-24 h-24 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-3">
                <User className="w-10 h-10 text-accent" />
              </div>
            )}
            <h1 className="text-xl font-bold text-foreground">{profile.display_name || 'Student'}</h1>
            <p className="text-sm text-accent font-medium">@{profile.username}</p>
            {library && <Badge variant="secondary" className="mt-2">🏛️ Library Owner</Badge>}

            {!isOwner && (
              <div className="flex justify-center gap-2 mt-4">
                <Button onClick={sendMessage} className="gap-1.5 rounded-full px-5 h-10 font-semibold">
                  <MessageCircle className="w-4 h-4" /> Message
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    const url = `${window.location.origin}/u/${profile.username}`;
                    const text = `Check out ${profile.display_name || '@' + profile.username} on Navadhyay: ${url}`;
                    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                  }}
                  className="gap-1.5 rounded-full px-4 h-10 border-green-500/40 text-green-600 hover:bg-green-500/10"
                >
                  <Share2 className="w-4 h-4" /> Share
                </Button>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-border">
              <button onClick={scrollToListings} className="text-center hover:bg-muted/40 rounded-lg py-1 transition-colors">
                <p className="text-lg font-bold text-foreground">{listings.length}</p>
                <p className="text-[10px] text-muted-foreground">Listings</p>
              </button>
              <div><p className="text-lg font-bold text-foreground">{profile.referral_count || 0}</p><p className="text-[10px] text-muted-foreground">Referrals</p></div>
              <div><p className="text-lg font-bold text-foreground">{library ? 1 : 0}</p><p className="text-[10px] text-muted-foreground">Libraries</p></div>
            </div>
          </CardContent>
        </Card>

        {(showPersonalBlock || showAddressBlock) && (
          <Card className="border-0 shadow-sm mb-4">
            <CardContent className="p-4 space-y-2">
              {showPersonalBlock && profile.college_name && <div className="flex items-center gap-2 text-sm"><GraduationCap className="w-4 h-4 text-muted-foreground" /><span className="text-foreground">{profile.college_name}</span></div>}
              {showPersonalBlock && profile.course && <div className="flex items-center gap-2 text-sm"><BookOpen className="w-4 h-4 text-muted-foreground" /><span className="text-foreground">{profile.course}</span></div>}
              {showAddressBlock && (
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="w-4 h-4 text-muted-foreground" />
                  <span className="text-foreground">
                    {[profile.mohalla, profile.area, profile.city].filter(Boolean).join(', ')}
                    {profile.pin_code ? ` · ${profile.pin_code}` : ''}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {(hideAddress || hidePersonal) && !isOwner && (
          <p className="text-[11px] text-muted-foreground italic text-center mb-3">
            🔒 Some details are hidden by this user
          </p>
        )}

        {library && (
          <Card className="border-0 shadow-sm mb-4 cursor-pointer hover:shadow-md transition" onClick={() => navigate(`/student/library/${library.id}`)}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center"><LibraryIcon className="w-6 h-6 text-accent" /></div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-foreground truncate">{library.name}</p>
                <p className="text-xs text-muted-foreground truncate">{library.address || library.business_type}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {listings.length > 0 && (
          <div ref={listingsRef}>
            <h3 className="text-sm font-semibold text-foreground mb-2">All Listings ({listings.length})</h3>
            <div className="space-y-2">
              {listings.map(l => {
                const img = l.image_url || (l.image_urls && l.image_urls[0]);
                return (
                  <Card key={l.id} className="border-0 shadow-sm cursor-pointer hover:shadow-md transition" onClick={() => navigate(`/student/listings/${l.id}`)}>
                    <CardContent className="p-3 flex items-center gap-3">
                      {img ? (
                        <LazyImage src={img} alt={l.title} className="w-14 h-14 rounded-lg shrink-0" />
                      ) : (
                        <div className="w-14 h-14 rounded-lg bg-muted flex items-center justify-center text-2xl shrink-0">🛍️</div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground truncate">{l.title}</p>
                        <p className="text-[10px] text-muted-foreground">{l.type}{l.city ? ` · ${l.city}` : ''}</p>
                      </div>
                      {l.price !== null && l.price !== undefined && (
                        Number(l.price) === 0
                          ? <Badge className="bg-emerald-600 text-white border-0 text-[10px]">FREE</Badge>
                          : <span className="text-sm font-semibold text-foreground">₹{l.price}</span>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserProfile;
