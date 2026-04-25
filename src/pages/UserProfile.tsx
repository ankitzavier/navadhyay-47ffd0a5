import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, MessageCircle, MapPin, GraduationCap, BookOpen, Library as LibraryIcon, Loader2, Share2, User } from 'lucide-react';
import { toast } from 'sonner';

const UserProfile = () => {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [library, setLibrary] = useState<any>(null);
  const [listings, setListings] = useState<any[]>([]);

  useEffect(() => {
    const load = async () => {
      if (!username) return;
      setLoading(true);
      const clean = username.replace(/^@/, '');
      const { data: prof } = await supabase
        .from('profiles')
        .select('*')
        .ilike('username', clean)
        .maybeSingle();
      if (!prof) { setLoading(false); return; }
      setProfile(prof);

      const [{ data: libs }, { data: lst }] = await Promise.all([
        supabase.from('libraries').select('*').eq('admin_id', prof.user_id).limit(1),
        supabase.from('listings').select('*').eq('user_id', prof.user_id).order('created_at', { ascending: false }).limit(6),
      ]);
      setLibrary(libs?.[0] || null);
      setListings(lst || []);
      setLoading(false);
    };
    load();
  }, [username]);

  const sendMessage = async () => {
    if (!user || !profile) return toast.error('Sign in first');
    if (user.id === profile.user_id) return toast.info('This is you');
    // Find any library to attach the message to (use library if owner, else any)
    let libId = library?.id;
    if (!libId) {
      const { data: l } = await supabase.from('libraries').select('id').limit(1).maybeSingle();
      libId = l?.id;
    }
    if (!libId) return toast.error('Cannot start chat');
    await supabase.from('messages').insert({
      sender_id: user.id,
      receiver_id: profile.user_id,
      library_id: libId,
      text: `Hi @${profile.username}!`,
    });
    toast.success('Message sent');
    // Open the conversation directly with this user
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

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><Loader2 className="w-8 h-8 animate-spin text-accent" /></div>;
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
              <img src={profile.avatar_url} alt="" className="w-24 h-24 rounded-full object-cover mx-auto mb-3" />
            ) : (
              <div className="w-24 h-24 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-3">
                <User className="w-10 h-10 text-accent" />
              </div>
            )}
            <h1 className="text-xl font-bold text-foreground">{profile.display_name || 'Student'}</h1>
            <p className="text-sm text-accent font-medium">@{profile.username}</p>
            {library && <Badge variant="secondary" className="mt-2">🏛️ Library Owner</Badge>}

            {user?.id !== profile.user_id && (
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
              <div><p className="text-lg font-bold text-foreground">{listings.length}</p><p className="text-[10px] text-muted-foreground">Listings</p></div>
              <div><p className="text-lg font-bold text-foreground">{profile.referral_count || 0}</p><p className="text-[10px] text-muted-foreground">Referrals</p></div>
              <div><p className="text-lg font-bold text-foreground">{library ? 1 : 0}</p><p className="text-[10px] text-muted-foreground">Libraries</p></div>
            </div>
          </CardContent>
        </Card>

        {(profile.city || profile.college_name || profile.course) && (
          <Card className="border-0 shadow-sm mb-4">
            <CardContent className="p-4 space-y-2">
              {profile.college_name && <div className="flex items-center gap-2 text-sm"><GraduationCap className="w-4 h-4 text-muted-foreground" /><span className="text-foreground">{profile.college_name}</span></div>}
              {profile.course && <div className="flex items-center gap-2 text-sm"><BookOpen className="w-4 h-4 text-muted-foreground" /><span className="text-foreground">{profile.course}</span></div>}
              {profile.city && <div className="flex items-center gap-2 text-sm"><MapPin className="w-4 h-4 text-muted-foreground" /><span className="text-foreground">{[profile.mohalla, profile.area, profile.city].filter(Boolean).join(', ')}{profile.pin_code ? ` · ${profile.pin_code}` : ''}</span></div>}
            </CardContent>
          </Card>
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
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-2">Recent Listings</h3>
            <div className="space-y-2">
              {listings.map(l => (
                <Card key={l.id} className="border-0 shadow-sm">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground truncate">{l.title}</p>
                        <p className="text-[10px] text-muted-foreground">{l.type}{l.city ? ` · ${l.city}` : ''}</p>
                      </div>
                      {l.price && <span className="text-sm font-semibold text-foreground">₹{l.price}</span>}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserProfile;
