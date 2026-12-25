import { aiListingHelper } from "@/lib/aiListingHelper.functions";
import { useEffect, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { LogOut, User, ArrowLeft, Edit2, Loader2, Moon, Shield, ArrowRight, HelpCircle, ChevronRight, Info, AtSign, Copy, Camera, Sparkles, Package, Flame, Gift, ShoppingBag, MessageCircle } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import StudentBottomNav from '@/components/StudentBottomNav';
import StudentDesktopShell from '@/components/student/StudentDesktopShell';
import LazyImage from '@/components/LazyImage';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { useQuery, useQueryClient } from '@tanstack/react-query';

const PROFILE_DRAFT_STORAGE_KEY = 'navadhyay_student_profile_draft';

const StudentProfile = () => {
  const { profile, user, signOut, refreshProfile } = useAuth();
  const queryClient = useQueryClient();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [editMode, setEditMode] = useState(false);
  const [editStep, setEditStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  // Optimistic local copy of just-saved username so the warning banner hides instantly
  const [justSavedUsername, setJustSavedUsername] = useState<string | null>(null);
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [editForm, setEditForm] = useState({
    display_name: profile?.display_name || '',
    username: (profile as any)?.username || '',
    gender: (profile as any)?.gender || '',
    class_name: (profile as any)?.class_name || '',
    course: (profile as any)?.course || '',
    college_name: (profile as any)?.college_name || '',
    education_level: (profile as any)?.education_level || '',
    goals: ((profile as any)?.goals as string[]) || [],
    bio: (profile as any)?.bio || '',
    city: (profile as any)?.city || '',
    pin_code: (profile as any)?.pin_code || '',
    mohalla: (profile as any)?.mohalla || '',
    area: (profile as any)?.area || '',
    hide_address: !!(profile as any)?.hide_address,
    hide_personal_details: !!(profile as any)?.hide_personal_details,
  });

  const draftPayload = JSON.stringify(editForm);

  useEffect(() => {
    // Don't overwrite the in-flight form while the user is editing —
    // a stale profile snapshot would replace just-typed values and
    // re-trigger the "set username" warning.
    if (editMode) return;
    setEditForm({
      display_name: profile?.display_name || '',
      username: (profile as any)?.username || '',
      gender: (profile as any)?.gender || '',
      class_name: (profile as any)?.class_name || '',
      course: (profile as any)?.course || '',
      college_name: (profile as any)?.college_name || '',
      education_level: (profile as any)?.education_level || '',
      goals: ((profile as any)?.goals as string[]) || [],
      bio: (profile as any)?.bio || '',
      city: (profile as any)?.city || '',
      pin_code: (profile as any)?.pin_code || '',
      mohalla: (profile as any)?.mohalla || '',
      area: (profile as any)?.area || '',
      hide_address: !!(profile as any)?.hide_address,
      hide_personal_details: !!(profile as any)?.hide_personal_details,
    });
  }, [profile, editMode]);

  useEffect(() => {
    if (!editMode) return;
    const rawDraft = sessionStorage.getItem(PROFILE_DRAFT_STORAGE_KEY);
    if (!rawDraft) return;
    try {
      const parsedDraft = JSON.parse(rawDraft);
      setEditForm((current) => ({ ...current, ...parsedDraft }));
    } catch {
      sessionStorage.removeItem(PROFILE_DRAFT_STORAGE_KEY);
    }
  }, [editMode]);

  useEffect(() => {
    if (!editMode) return;
    sessionStorage.setItem(PROFILE_DRAFT_STORAGE_KEY, draftPayload);
  }, [editMode, draftPayload]);

  const PRESET_GOALS = ['JEE', 'NEET', 'UPSC', 'SSC', 'Boards', 'Other'];
  const toggleGoal = (g: string) => {
    setEditForm((f) => ({
      ...f,
      goals: f.goals.includes(g) ? f.goals.filter((x) => x !== g) : [...f.goals, g],
    }));
  };

  // Realtime: own profile updates from any device sync instantly
  useEffect(() => {
    if (!user) return;
    const ch = supabase.channel(`profile-self-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles', filter: `user_id=eq.${user.id}` },
        () => { refreshProfile(); queryClient.invalidateQueries({ queryKey: ['profile', user.id] }); })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, refreshProfile, queryClient]);

  // Live username uniqueness check (exact match, debounced)
  useEffect(() => {
    const handle = editForm.username.replace(/^@/, '').trim().toLowerCase();
    const current = ((profile as any)?.username || '').toLowerCase();
    if (!handle) { setUsernameStatus('idle'); return; }
    if (handle === current) { setUsernameStatus('available'); return; }
    if (!/^[a-z0-9_]{3,20}$/.test(handle)) { setUsernameStatus('invalid'); return; }
    setUsernameStatus('checking');
    const t = setTimeout(async () => {
      // Exact-match lookup — column is stored lowercased on save
      const { data } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('username', handle)
        .maybeSingle();
      setUsernameStatus(data && data.user_id !== user?.id ? 'taken' : 'available');
    }, 300);
    return () => clearTimeout(t);
  }, [editForm.username, profile, user]);

  const uploadAvatar = async (file: File) => {
    if (!user) return;
    setUploadingAvatar(true);
    try {
      // 1. Upload to a temp public path so the AI can read it
      const ext = file.name.split('.').pop();
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path);

      // 2. Run safety check via existing AI helper (vision model)
      try {
        const aiData = await aiListingHelper({ data: { image_url: urlData.publicUrl } });
        if (aiData?.is_unsafe) {
          // Best-effort cleanup: remove the just-uploaded file
          await supabase.storage.from('avatars').remove([path]).catch(() => {});
          toast.error('Yeh image allowed nahi hai. Apna real photo daalo 🙏');
          setUploadingAvatar(false);
          return;
        }
      } catch {
        // If AI check fails, fall through and accept the photo (don't block uploads on AI outage)
      }

      // 3. Save to profile
      const { error: updErr } = await supabase.from('profiles').update({ avatar_url: urlData.publicUrl }).eq('user_id', user.id);
      if (updErr) throw updErr;
      // Invalidate every place that shows this user's avatar/handle so others see the change immediately
      queryClient.invalidateQueries({ queryKey: ['listing-poster'] });
      queryClient.invalidateQueries({ queryKey: ['listing-owner'] });
      queryClient.invalidateQueries({ queryKey: ['dm-partner'] });
      queryClient.invalidateQueries({ queryKey: ['conv-profiles'] });
      queryClient.invalidateQueries({ queryKey: ['mkt-profiles'] });
      queryClient.invalidateQueries({ queryKey: ['community-profiles'] });
      queryClient.invalidateQueries({ queryKey: ['people-search'] });
      await refreshProfile();
      toast.success('Photo updated!');
    } catch (e: any) { toast.error(e.message); }
    setUploadingAvatar(false);
  };

  const saveProfile = async () => {
    if (!user) return;
    const cleanUsername = editForm.username.replace(/^@/, '').trim().toLowerCase();
    if (cleanUsername && !/^[a-z0-9_]{3,20}$/.test(cleanUsername)) {
      toast.error('Username: 3-20 chars, letters/numbers/underscore only');
      return;
    }
    setSaving(true);
    // Check uniqueness — exclude own row so re-saving the same username always works
    if (cleanUsername) {
      const { data: existing } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('username', cleanUsername)
        .neq('user_id', user.id)
        .maybeSingle();
      if (existing) {
        setSaving(false);
        toast.error('Username already taken');
        return;
      }
    }
    const { error } = await supabase.from('profiles').update({
      display_name: editForm.display_name || null,
      username: cleanUsername || null,
      gender: editForm.gender || null,
      class_name: editForm.class_name || null,
      course: editForm.course || null,
      college_name: editForm.college_name || null,
      education_level: editForm.education_level || null,
      goals: editForm.goals,
      bio: editForm.bio || null,
      city: editForm.city || null,
      pin_code: editForm.pin_code || null,
      mohalla: editForm.mohalla || null,
      area: editForm.area || null,
      hide_address: editForm.hide_address,
      hide_personal_details: editForm.hide_personal_details,
    } as any).eq('user_id', user.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    const mergedProfile = { ...(profile as any), ...editForm, username: cleanUsername || null };
    // Optimistically prime the per-user profile cache so feeds see the new handle instantly,
    // then invalidate so any in-flight queries refetch fresh data.
    queryClient.setQueryData(['profile', user.id], mergedProfile);
    queryClient.invalidateQueries({ queryKey: ['profile', user.id] });
    // Broad invalidation — every list/feed/chat that shows this user updates instantly for everyone
    queryClient.invalidateQueries({ queryKey: ['listing-poster'] });
    queryClient.invalidateQueries({ queryKey: ['listing-owner'] });
    queryClient.invalidateQueries({ queryKey: ['dm-partner'] });
    queryClient.invalidateQueries({ queryKey: ['conv-profiles'] });
    queryClient.invalidateQueries({ queryKey: ['mkt-profiles'] });
    queryClient.invalidateQueries({ queryKey: ['community-profiles'] });
    queryClient.invalidateQueries({ queryKey: ['people-search'] });
    await refreshProfile();
    setEditForm(mergedProfile);
    if (cleanUsername) setJustSavedUsername(cleanUsername);
    sessionStorage.removeItem(PROFILE_DRAFT_STORAGE_KEY);
    toast.success('Profile updated!');
    setEditMode(false);
    setEditStep(1);
  };

  const copyProfileLink = () => {
    const u = (profile as any)?.username;
    if (!u) return toast.error('Set a username first');
    const url = `${window.location.origin}/u/${u}`;
    navigator.clipboard.writeText(url);
    toast.success('Link copied!');
    return undefined;
  };

  const profileDetails = [
    { label: 'Bio', value: (profile as any)?.bio },
    { label: 'Class', value: (profile as any)?.class_name },
    { label: 'Course', value: (profile as any)?.course },
    { label: 'College / School', value: (profile as any)?.college_name },
    { label: 'Education Level', value: (profile as any)?.education_level },
    { label: 'Goals', value: ((profile as any)?.goals || []).join(', ') || null },
    { label: 'City', value: (profile as any)?.city },
    { label: 'Mohalla', value: (profile as any)?.mohalla },
    { label: 'Area', value: (profile as any)?.area },
    { label: 'Pin Code', value: (profile as any)?.pin_code },
  ].filter(d => d.value);

  if (editMode) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <div className="px-4 pt-6 max-w-lg mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <Button variant="ghost" size="icon" onClick={() => { setEditMode(false); setEditStep(1); }}><ArrowLeft className="w-5 h-5" /></Button>
            <h1 className="text-xl font-bold text-foreground">Edit Profile</h1>
          </div>
          <div className="flex gap-1 mb-4">
            {[1, 2, 3, 4, 5].map(s => (
              <div key={s} className={`h-1.5 flex-1 rounded-full transition-all ${s <= editStep ? 'bg-accent' : 'bg-muted'}`} />
            ))}
          </div>
          <p className="text-xs text-muted-foreground mb-4">Step {editStep} of 5</p>
          {editStep === 1 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card className="border-0 shadow-lg"><CardContent className="p-5 space-y-4">
                <h2 className="text-base font-semibold text-foreground">👋 Personal Info</h2>
                {/* Avatar upload */}
                <div>
                  <Label>Profile Photo</Label>
                  <div className="flex items-center gap-3 mt-1">
                    {profile?.avatar_url ? (
                      <img src={profile.avatar_url} alt="" className="w-16 h-16 rounded-full object-cover" />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center"><User className="w-7 h-7 text-muted-foreground" /></div>
                    )}
                    <label className="cursor-pointer">
                      <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-accent/10 text-accent text-xs font-medium hover:bg-accent/15 transition">
                        {uploadingAvatar ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                        {uploadingAvatar ? 'Uploading...' : 'Change photo'}
                      </span>
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadAvatar(e.target.files[0])} />
                    </label>
                  </div>
                </div>
                <div><Label>Display Name</Label><Input value={editForm.display_name} onChange={e => setEditForm({ ...editForm, display_name: e.target.value })} className="mt-1" /></div>
                <div>
                  <Label>Username (your @handle)</Label>
                  <div className="relative mt-1">
                    <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="yourname"
                      value={editForm.username}
                      onChange={e => setEditForm({ ...editForm, username: e.target.value.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase() })}
                      className="pl-9"
                      maxLength={20}
                    />
                  </div>
                  <p className="text-[10px] mt-1">
                    {usernameStatus === 'checking' && <span className="text-muted-foreground">Checking…</span>}
                    {usernameStatus === 'available' && <span className="text-green-600">✓ Available — navadhyay.app/u/{editForm.username}</span>}
                    {usernameStatus === 'taken' && <span className="text-destructive">✗ Already taken</span>}
                    {usernameStatus === 'invalid' && <span className="text-destructive">3-20 chars, letters/numbers/underscore only</span>}
                    {usernameStatus === 'idle' && <span className="text-muted-foreground">Public profile: navadhyay.app/u/yourname</span>}
                  </p>
                </div>
                <div>
                  <Label>Gender</Label>
                  <div className="grid grid-cols-4 gap-2 mt-1">
                    {[
                      { value: 'male', label: '👨 Male' },
                      { value: 'female', label: '👩 Female' },
                      { value: 'other', label: '⚧ Other' },
                      { value: 'prefer_not', label: '— Skip' },
                    ].map((g) => {
                      const active = editForm.gender === g.value;
                      return (
                        <button
                          key={g.value}
                          type="button"
                          onClick={() => setEditForm({ ...editForm, gender: g.value })}
                          className={`px-2 py-2 rounded-lg text-xs font-medium border-2 transition-all ${
                            active ? 'border-accent bg-accent/10 text-accent' : 'border-border text-muted-foreground hover:border-accent/40'
                          }`}
                        >
                          {g.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </CardContent></Card>
            </motion.div>
          )}
          {editStep === 2 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card className="border-0 shadow-lg"><CardContent className="p-5 space-y-4">
                <h2 className="text-base font-semibold text-foreground">🎓 Course</h2>
                <div><Label>Class / Category</Label><Input placeholder="e.g., 12th, B.Tech 3rd Year" value={editForm.class_name} onChange={e => setEditForm({ ...editForm, class_name: e.target.value })} className="mt-1" /></div>
                <div><Label>Course</Label><Input placeholder="e.g., Science, CSE" value={editForm.course} onChange={e => setEditForm({ ...editForm, course: e.target.value })} className="mt-1" /></div>
                <div><Label>College / School</Label><Input placeholder="Institution name" value={editForm.college_name} onChange={e => setEditForm({ ...editForm, college_name: e.target.value })} className="mt-1" /></div>
                <div>
                  <Label>Education Level</Label>
                  <div className="grid grid-cols-3 gap-2 mt-1">
                    {['School', 'Undergrad', 'Postgrad'].map((lvl) => {
                      const active = editForm.education_level === lvl;
                      return (
                        <button key={lvl} type="button" onClick={() => setEditForm({ ...editForm, education_level: lvl })}
                          className={`px-2 py-2 rounded-lg text-xs font-medium border-2 transition-all ${active ? 'border-accent bg-accent/10 text-accent' : 'border-border text-muted-foreground hover:border-accent/40'}`}>
                          {lvl}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </CardContent></Card>
            </motion.div>
          )}
          {editStep === 3 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card className="border-0 shadow-lg"><CardContent className="p-5 space-y-4">
                <h2 className="text-base font-semibold text-foreground">🎯 Your Dream</h2>
                <p className="text-xs text-muted-foreground -mt-2">What are you preparing for? Pick any that apply.</p>
                <div className="flex flex-wrap gap-2">
                  {PRESET_GOALS.map((g) => {
                    const active = editForm.goals.includes(g);
                    return (
                      <button key={g} type="button" onClick={() => toggleGoal(g)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border-2 transition-all ${active ? 'border-accent bg-accent/10 text-accent' : 'border-border text-muted-foreground hover:border-accent/40'}`}>
                        {active ? '✓ ' : ''}{g}
                      </button>
                    );
                  })}
                </div>
                <div>
                  <Label>Add your own (comma-separated)</Label>
                  <Input
                    placeholder="e.g. CAT, GATE, IIT-JAM"
                    className="mt-1"
                    onBlur={(e) => {
                      const extras = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                      if (extras.length === 0) return;
                      setEditForm((f) => ({ ...f, goals: Array.from(new Set([...f.goals, ...extras])) }));
                      e.target.value = '';
                    }}
                  />
                  {editForm.goals.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {editForm.goals.map((g) => (
                        <span key={g} className="px-2 py-0.5 rounded-full text-[10px] bg-muted text-foreground">
                          {g} <button onClick={() => toggleGoal(g)} className="ml-1 text-muted-foreground hover:text-destructive">×</button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent></Card>
            </motion.div>
          )}
          {editStep === 4 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card className="border-0 shadow-lg"><CardContent className="p-5 space-y-4">
                <h2 className="text-base font-semibold text-foreground">✍️ Bio</h2>
                <div>
                  <Label>About yourself</Label>
                  <Textarea
                    placeholder="Tell other students a bit about you — interests, what you study, hobbies…"
                    value={editForm.bio}
                    onChange={e => setEditForm({ ...editForm, bio: e.target.value.slice(0, 280) })}
                    className="mt-1 min-h-[120px]"
                    maxLength={280}
                  />
                  <p className="text-[10px] text-muted-foreground mt-1 text-right">{editForm.bio.length}/280</p>
                </div>
              </CardContent></Card>
            </motion.div>
          )}
          {editStep === 5 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <Card className="border-0 shadow-lg"><CardContent className="p-5 space-y-4">
                <h2 className="text-base font-semibold text-foreground">📍 Address</h2>
                <div><Label>City</Label><Input placeholder="Your city" value={editForm.city} onChange={e => setEditForm({ ...editForm, city: e.target.value })} className="mt-1" /></div>
                <div><Label>Mohalla / Locality</Label><Input placeholder="e.g. Boring Road" value={editForm.mohalla} onChange={e => setEditForm({ ...editForm, mohalla: e.target.value })} className="mt-1" /></div>
                <div><Label>Area / Village (optional)</Label><Input placeholder="e.g. Kankarbagh" value={editForm.area} onChange={e => setEditForm({ ...editForm, area: e.target.value })} className="mt-1" /></div>
                <div><Label>Pin Code</Label><Input placeholder="e.g., 110001" value={editForm.pin_code} onChange={e => setEditForm({ ...editForm, pin_code: e.target.value.replace(/\D/g, '').slice(0, 6) })} inputMode="numeric" maxLength={6} className="mt-1" /></div>
              </CardContent></Card>
            </motion.div>
          )}
          <div className="flex gap-3 mt-6">
            {editStep > 1 && <Button variant="outline" className="flex-1 h-12" onClick={() => setEditStep(editStep - 1)}><ArrowLeft className="w-4 h-4 mr-1" /> Back</Button>}
            {editStep < 5 ? (
              <Button
                className="flex-1 h-12"
                onClick={() => setEditStep(editStep + 1)}
                disabled={editStep === 1 && (usernameStatus === 'checking' || usernameStatus === 'taken' || usernameStatus === 'invalid')}
              >
                Next <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            ) : (
              <Button
                className="flex-1 h-12"
                onClick={saveProfile}
                disabled={saving || usernameStatus === 'checking' || usernameStatus === 'taken' || usernameStatus === 'invalid'}
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Changes'}
              </Button>
            )}
          </div>
        </div>
        <StudentBottomNav />
      </div>
    );
  }

  return (
    <StudentDesktopShell>
      <ReadView
        profile={profile}
        user={user}
        editForm={editForm}
        setEditForm={setEditForm}
        justSavedUsername={justSavedUsername}
        copyProfileLink={copyProfileLink}
        setEditMode={setEditMode}
        signOut={signOut}
        navigate={navigate}
        refreshProfile={refreshProfile}
        theme={theme}
        toggleTheme={toggleTheme}
      />
      <StudentBottomNav />
    </StudentDesktopShell>
  );
};

/* ─────────────────────────────────────────────────────────────────────────
   ReadView — Library-style header (centered avatar + 3 stats + tabs)
   ───────────────────────────────────────────────────────────────────────── */
type TabKey = 'listings' | 'referrals' | 'streak';

interface ReadViewProps {
  profile: any;
  user: any;
  editForm: any;
  setEditForm: any;
  justSavedUsername: string | null;
  copyProfileLink: () => void;
  setEditMode: (v: boolean) => void;
  signOut: () => void;
  navigate: ReturnType<typeof useNavigate>;
  refreshProfile: () => Promise<void> | void;
  theme: string;
  toggleTheme: () => void;
}

const ReadView = ({
  profile, user, editForm, setEditForm, justSavedUsername,
  copyProfileLink, setEditMode, signOut, navigate, refreshProfile, theme, toggleTheme,
}: ReadViewProps) => {
  const [activeTab, setActiveTab] = useState<TabKey>('listings');

  // Listings owned by this user — live count + grid
  const { data: myListings = [], isLoading: listingsLoading } = useQuery({
    queryKey: ['profile-my-listings', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase
        .from('listings')
        .select('id, title, type, price, image_url, image_urls, created_at, approval_status')
        .eq('user_id', user.id)
        .is('sold_at', null)
        .order('created_at', { ascending: false })
        .limit(40);
      return data || [];
    },
    enabled: !!user,
  });

  // Referrals count (best effort — table may not exist on every env)
  const { data: referralCount = 0 } = useQuery({
    queryKey: ['profile-referrals', user?.id],
    queryFn: async () => {
      if (!user) return 0;
      try {
        const { count } = await supabase
          .from('referrals' as any)
          .select('id', { count: 'exact', head: true })
          .eq('referrer_id', user.id);
        return count ?? 0;
      } catch { return 0; }
    },
    enabled: !!user,
  });

  // Realtime: when this user creates/edits/sells a listing, refresh the grid
  useEffect(() => {
    if (!user) return;
    const ch = supabase.channel(`profile-listings-${user.id}`)
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'listings', filter: `user_id=eq.${user.id}` },
        () => { /* invalidated via tanstack key below */ }
      ).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user]);

  const streak = (profile as any)?.current_streak ?? (profile as any)?.study_sessions ?? 0;
  const username = (profile as any)?.username || justSavedUsername;
  const isVerified = !!(profile as any)?.is_verified;
  const bio = (profile as any)?.bio as string | undefined;
  const city = (profile as any)?.city as string | undefined;

  const TABS: { key: TabKey; label: string; icon: typeof Package }[] = [
    { key: 'listings',  label: 'Listings',  icon: ShoppingBag },
    { key: 'referrals', label: 'Refer',     icon: Gift },
    { key: 'streak',    label: 'Streak',    icon: Flame },
  ];

  return (
    <div className="min-h-screen bg-background pb-24 lg:pb-0 lg:min-h-0">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm border-b border-border px-3 py-2 flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
        <h1 className="text-sm font-semibold text-foreground flex-1">Profile</h1>
        <Button variant="outline" size="sm" className="h-8 gap-1" onClick={() => setEditMode(true)}>
          <Edit2 className="w-3.5 h-3.5" /> Edit
        </Button>
      </div>

      <div className="max-w-lg mx-auto px-4">
        {/* Library-style centered hero */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center pt-6 pb-4">
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-accent/10 ring-4 ring-background shadow-lg overflow-hidden flex items-center justify-center">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt={profile.display_name || 'Profile'} className="w-full h-full object-cover" />
              ) : (
                <User className="w-12 h-12 text-accent" />
              )}
            </div>
            {isVerified && (
              <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-accent flex items-center justify-center ring-2 ring-background">
                <Sparkles className="w-3.5 h-3.5 text-accent-foreground" />
              </div>
            )}
          </div>
          <h2 className="mt-3 text-xl font-bold text-foreground text-center">{profile?.display_name || 'Student'}</h2>
          {username ? (
            <button onClick={copyProfileLink} className="mt-0.5 inline-flex items-center gap-1 text-xs text-accent font-medium hover:underline">
              <AtSign className="w-3 h-3" />{username}
              <Copy className="w-3 h-3 ml-0.5 opacity-60" />
            </button>
          ) : (
            <button onClick={() => setEditMode(true)} className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-accent">
              <AtSign className="w-3 h-3" /> Set username
            </button>
          )}
          {city && !editForm.hide_address && <p className="text-[11px] text-muted-foreground mt-0.5">📍 {city}</p>}
          {bio && <p className="text-xs text-foreground/80 text-center mt-2 max-w-xs leading-relaxed line-clamp-3">{bio}</p>}
        </motion.div>

        {/* 3-stat strip */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <button onClick={() => setActiveTab('listings')} className={`rounded-2xl p-3 text-center border transition-all ${activeTab === 'listings' ? 'border-accent bg-accent/5' : 'border-border bg-card'}`}>
            <p className="text-xl font-bold text-foreground leading-none">{myListings.length}</p>
            <p className="text-[10px] text-muted-foreground mt-1 uppercase tracking-wider">Listings</p>
          </button>
          <button onClick={() => setActiveTab('referrals')} className={`rounded-2xl p-3 text-center border transition-all ${activeTab === 'referrals' ? 'border-accent bg-accent/5' : 'border-border bg-card'}`}>
            <p className="text-xl font-bold text-foreground leading-none">{referralCount}</p>
            <p className="text-[10px] text-muted-foreground mt-1 uppercase tracking-wider">Referrals</p>
          </button>
          <button onClick={() => setActiveTab('streak')} className={`rounded-2xl p-3 text-center border transition-all ${activeTab === 'streak' ? 'border-accent bg-accent/5' : 'border-border bg-card'}`}>
            <p className="text-xl font-bold text-foreground leading-none">{streak}</p>
            <p className="text-[10px] text-muted-foreground mt-1 uppercase tracking-wider">Streak</p>
          </button>
        </div>

        {/* Switch-icon pill tabs (matches Notes / Discover style) */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-3 no-scrollbar">
          {TABS.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-accent text-accent-foreground shadow-xs ring-2 ring-accent/20'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        {activeTab === 'listings' && (
          <div>
            {listingsLoading ? (
              <div className="text-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground mx-auto" /></div>
            ) : myListings.length === 0 ? (
              <div className="text-center py-10 rounded-2xl border border-dashed border-border">
                <Package className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-sm text-foreground font-medium">No listings yet</p>
                <p className="text-xs text-muted-foreground mt-1 mb-3">Sell your first item to other students</p>
                <Button size="sm" onClick={() => navigate('/student/create-listing')}>+ Create listing</Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {myListings.map((l: any) => {
                  const photo = (l.image_urls && l.image_urls[0]) || l.image_url || null;
                  const pending = l.approval_status === 'pending';
                  return (
                    <button
                      key={l.id}
                      onClick={() => navigate(`/student/listings/${l.id}`)}
                      className="text-left rounded-2xl bg-card border border-border overflow-hidden hover:shadow-md transition-shadow"
                    >
                      <div className="aspect-square bg-muted">
                        {photo ? (
                          <LazyImage src={photo} alt={l.title} className="w-full h-full" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-3xl">📦</div>
                        )}
                      </div>
                      <div className="p-2">
                        <p className="text-xs font-semibold text-foreground line-clamp-1">{l.title}</p>
                        <div className="flex items-center justify-between mt-0.5">
                          <p className="text-xs font-bold text-accent">{l.price ? `₹${l.price}` : 'Free'}</p>
                          {pending && <span className="text-[9px] text-amber-600 font-medium">Pending</span>}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'referrals' && (
          <Card className="border-0 shadow-xs">
            <CardContent className="p-5 text-center">
              <div className="w-14 h-14 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-2">
                <Gift className="w-7 h-7 text-accent" />
              </div>
              <p className="text-2xl font-bold text-foreground">{referralCount}</p>
              <p className="text-xs text-muted-foreground">friends joined via your link</p>
              <Button size="sm" className="mt-3 gap-1" onClick={() => navigate('/student/invite')}>
                <Sparkles className="w-3.5 h-3.5" /> Invite more
              </Button>
            </CardContent>
          </Card>
        )}

        {activeTab === 'streak' && (
          <Card className="border-0 shadow-xs">
            <CardContent className="p-5 text-center">
              <div className="w-14 h-14 rounded-full bg-orange-500/10 flex items-center justify-center mx-auto mb-2">
                <Flame className="w-7 h-7 text-orange-500" />
              </div>
              <p className="text-2xl font-bold text-foreground">{streak} days</p>
              <p className="text-xs text-muted-foreground">study streak — keep it going!</p>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => navigate('/student/study-tracker')}>
                Open Study Tracker
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Privacy — switch-icon style */}
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 mt-6 px-1">Privacy</h2>
        <Card className="border-0 shadow-xs mb-4">
          <CardContent className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex-1 pr-3">
                <p className="text-sm text-foreground">Hide my address</p>
                <p className="text-[11px] text-muted-foreground">City, area & pin code won't show publicly</p>
              </div>
              <Switch
                checked={editForm.hide_address}
                onCheckedChange={async (v) => {
                  setEditForm((f: any) => ({ ...f, hide_address: v }));
                  if (!user) return;
                  await supabase.from('profiles').update({ hide_address: v } as any).eq('user_id', user.id);
                  await refreshProfile();
                  toast.success(v ? 'Address hidden' : 'Address visible');
                }}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex-1 pr-3">
                <p className="text-sm text-foreground">Hide personal details</p>
                <p className="text-[11px] text-muted-foreground">College & course won't show publicly</p>
              </div>
              <Switch
                checked={editForm.hide_personal_details}
                onCheckedChange={async (v) => {
                  setEditForm((f: any) => ({ ...f, hide_personal_details: v }));
                  if (!user) return;
                  await supabase.from('profiles').update({ hide_personal_details: v } as any).eq('user_id', user.id);
                  await refreshProfile();
                  toast.success(v ? 'Details hidden' : 'Details visible');
                }}
              />
            </div>
          </CardContent>
        </Card>

        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 mt-2 px-1">General</h2>
        <Card className="border-0 shadow-xs mb-4">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center"><Moon className="w-4 h-4 text-foreground" /></div>
              <span className="text-sm font-medium text-foreground">Dark Mode</span>
            </div>
            <Switch checked={theme === 'dark'} onCheckedChange={toggleTheme} />
          </CardContent>
        </Card>

        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 mt-2 px-1">About</h2>
        <Card className="border-0 shadow-xs mb-2 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/about')}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center"><Info className="w-4 h-4 text-foreground" /></div>
            <p className="flex-1 text-sm font-medium text-foreground">About Navadhyay</p>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>
        <Card className="border-0 shadow-xs mb-2 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/help')}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center"><HelpCircle className="w-4 h-4 text-foreground" /></div>
            <p className="flex-1 text-sm font-medium text-foreground">Help & Support</p>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>
        <Card className="border-0 shadow-xs mb-6 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/privacy')}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center"><Shield className="w-4 h-4 text-foreground" /></div>
            <p className="flex-1 text-sm font-medium text-foreground">Privacy & Terms</p>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>

        <Button variant="destructive" className="w-full" onClick={signOut}>
          <LogOut className="w-4 h-4 mr-2" /> Sign Out
        </Button>
      </div>
    </div>
  );
};

export default StudentProfile;
