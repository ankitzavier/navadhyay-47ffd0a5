import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { LogOut, User, ArrowLeft, Edit2, Loader2, Moon, Shield, Sparkles, ArrowRight, HelpCircle, ChevronRight, Info, Award, AtSign, Copy, Camera, AlertTriangle } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import StudentBottomNav from '@/components/StudentBottomNav';
import StudentDesktopShell from '@/components/student/StudentDesktopShell';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { BadgeGrid } from '@/components/BadgeSystem';
import { useQueryClient } from '@tanstack/react-query';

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
        const { data: aiData } = await supabase.functions.invoke('ai-listing-helper', {
          body: { image_url: urlData.publicUrl },
        });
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
    // Check uniqueness if changed (exact match)
    const currentUsername = ((profile as any)?.username || '').toLowerCase();
    if (cleanUsername && cleanUsername !== currentUsername) {
      const { data: existing } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('username', cleanUsername)
        .maybeSingle();
      if (existing && existing.user_id !== user.id) {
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
    // Optimistically prime the per-user profile cache so feeds see the new handle instantly,
    // then invalidate so any in-flight queries refetch fresh data.
    queryClient.setQueryData(['profile', user.id], { ...(profile as any), ...editForm, username: cleanUsername || null });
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
    if (cleanUsername) setJustSavedUsername(cleanUsername);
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
    <div className="min-h-screen bg-background pb-20 lg:pb-0 lg:min-h-0">
      <div className="px-4 pt-6 max-w-lg mx-auto lg:px-0 lg:pt-0">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground">Profile</h1>
        </div>

        {/* Prominent username call-out when missing */}
        {!(profile as any)?.username && !justSavedUsername && (
          <motion.button
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={() => { setEditMode(true); setEditStep(1); }}
            className="w-full mb-4 p-3 rounded-xl bg-amber-500/10 border-2 border-amber-500/30 text-left flex items-center gap-3 hover:bg-amber-500/15 transition"
          >
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">⚠️ Set your @username</p>
              <p className="text-[11px] text-muted-foreground">So friends can find you and you can share your profile link</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
          </motion.button>
        )}

        {/* Profile Card */}
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-0 shadow-md mb-6">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4 mb-4">
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="" className="w-16 h-16 rounded-full object-cover" />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center"><User className="w-7 h-7 text-accent" /></div>
                )}
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-semibold text-foreground truncate">{profile?.display_name || 'Student'}</h2>
                  {((profile as any)?.username || justSavedUsername) ? (
                    <button onClick={copyProfileLink} className="flex items-center gap-1 mt-0.5 text-xs text-accent font-medium hover:underline">
                      <AtSign className="w-3 h-3" />{(profile as any)?.username || justSavedUsername}
                      <Copy className="w-3 h-3 ml-1 opacity-60" />
                    </button>
                  ) : (
                    <button onClick={() => setEditMode(true)} className="flex items-center gap-1 mt-0.5 text-xs text-muted-foreground hover:text-accent">
                      <AtSign className="w-3 h-3" /> Set username
                    </button>
                  )}
                </div>
                <Button variant="outline" size="icon" onClick={() => setEditMode(true)}><Edit2 className="w-4 h-4" /></Button>
              </div>
              {profileDetails.length > 0 ? (
                <div className="space-y-3">
                  {profileDetails.map(d => (
                    <div key={d.label} className="p-4 rounded-xl bg-muted/50">
                      <p className="text-xs text-muted-foreground">{d.label}</p>
                      <p className="font-medium text-foreground">{d.value}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-accent/5 text-center">
                  <p className="text-sm text-muted-foreground">No details added yet</p>
                  <Button variant="link" className="text-accent text-xs mt-1" onClick={() => setEditMode(true)}>Add your details →</Button>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Badges */}
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <div className="mb-4">
            <div className="flex items-center gap-2 mb-3">
              <Award className="w-4 h-4 text-accent" />
              <h3 className="text-sm font-semibold text-foreground">Badges & Achievements</h3>
            </div>
            <BadgeGrid />
          </div>
        </motion.div>

        {/* Motivational */}
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="border-0 shadow-sm mb-4 bg-accent/5">
            <CardContent className="p-4 flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-accent shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-foreground">Navadhyay helps students grow</p>
                <p className="text-xs text-muted-foreground mt-1">Find ebooks, connect locally, and discover opportunities. Your journey to success starts here! 🚀</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Privacy controls */}
        <Card className="border-0 shadow-sm mb-2">
          <CardContent className="p-4 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Shield className="w-4 h-4 text-accent" /> Privacy
            </div>
            <div className="flex items-center justify-between">
              <div className="flex-1 pr-3">
                <p className="text-sm text-foreground">Hide my address</p>
                <p className="text-[11px] text-muted-foreground">City, area & pin code won't show on your public profile</p>
              </div>
              <Switch
                checked={editForm.hide_address}
                onCheckedChange={async (v) => {
                  setEditForm((f) => ({ ...f, hide_address: v }));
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
                <p className="text-[11px] text-muted-foreground">College & course won't show on your public profile</p>
              </div>
              <Switch
                checked={editForm.hide_personal_details}
                onCheckedChange={async (v) => {
                  setEditForm((f) => ({ ...f, hide_personal_details: v }));
                  if (!user) return;
                  await supabase.from('profiles').update({ hide_personal_details: v } as any).eq('user_id', user.id);
                  await refreshProfile();
                  toast.success(v ? 'Details hidden' : 'Details visible');
                }}
              />
            </div>
          </CardContent>
        </Card>

        {/* Dark Mode */}
        <Card className="border-0 shadow-sm mb-2">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center"><Moon className="w-4 h-4 text-foreground" /></div>
              <span className="text-sm font-medium text-foreground">Dark Mode</span>
            </div>
            <Switch checked={theme === 'dark'} onCheckedChange={toggleTheme} />
          </CardContent>
        </Card>

        {/* About Navadhyay */}
        <Card className="border-0 shadow-sm mb-2 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/about')}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center"><Info className="w-4 h-4 text-foreground" /></div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">About Navadhyay</p>
              <p className="text-xs text-muted-foreground">Learn about our mission</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>

        {/* Help & Support */}
        <Card className="border-0 shadow-sm mb-2 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/help')}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center"><HelpCircle className="w-4 h-4 text-foreground" /></div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">Help & Support</p>
              <p className="text-xs text-muted-foreground">Get help with your account</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>

        {/* Privacy & Terms */}
        <Card className="border-0 shadow-sm mb-6 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/privacy')}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center"><Shield className="w-4 h-4 text-foreground" /></div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">Privacy & Terms</p>
              <p className="text-xs text-muted-foreground">Read our policies</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </CardContent>
        </Card>

        {/* Sign Out */}
        <Button variant="destructive" className="w-full" onClick={signOut}>
          <LogOut className="w-4 h-4 mr-2" /> Sign Out
        </Button>
      </div>
      <StudentBottomNav />
    </div>
    </StudentDesktopShell>
  );
};

export default StudentProfile;
