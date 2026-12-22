import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { ArrowLeft, Users, MessageCircle, Sparkles, MapPin, Search, UserCircle2, Filter, X } from 'lucide-react';
import { toast } from 'sonner';
import StudentBottomNav from '@/components/StudentBottomNav';
import { motion } from 'framer-motion';

type View = 'find' | 'profile';

const CATEGORIES = [
  { key: 'all', label: '🌐 All' },
  { key: 'study', label: '📚 Study Partner' },
  { key: 'room', label: '🪑 Room' },
  { key: 'work', label: '💼 Work' },
  { key: 'project', label: '🛠 Project' },
  { key: 'exam', label: '🎯 Exam Prep' },
  { key: 'casual', label: '☕ Casual' },
];

const PAGE_SIZE = 12;

const StudyBuddies = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [view, setView] = useState<View>('find');
  const [search, setSearch] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState({ city: '', pin_code: '', subject: '', time: '' });
  const [category, setCategory] = useState<string>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [form, setForm] = useState({ goal: '', subjects: '', preferred_time: '', city: '', pin_code: '', bio: '', is_active: true, category: 'study' });

  const { data: buddies = [], isLoading } = useQuery({
    queryKey: ['study-buddies'],
    queryFn: async () => {
      const { data } = await supabase.from('study_buddy_profiles' as any).select('*').eq('is_active', true).order('updated_at', { ascending: false }).limit(200);
      return (data as any[]) || [];
    },
  });

  const { data: myProfile } = useQuery({
    queryKey: ['my-buddy-profile', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from('study_buddy_profiles' as any).select('*').eq('user_id', user!.id).maybeSingle();
      if (data) {
        const goal: string = (data as any).goal || '';
        const m = goal.match(/^\[(study|room|work|project|exam|casual)\]\s*/i);
        setForm({
          goal: m ? goal.slice(m[0].length) : goal,
          subjects: ((data as any).subjects || []).join(', '),
          preferred_time: (data as any).preferred_time || '',
          city: (data as any).city || '',
          pin_code: (data as any).pin_code || '',
          bio: (data as any).bio || '',
          is_active: (data as any).is_active ?? true,
          category: m ? m[1].toLowerCase() : 'study',
        });
      }
      return data as any;
    },
  });

  const buddyUserIds = buddies.map((b: any) => b.user_id).filter((id: string) => id !== user?.id);
  const { data: profiles = [] } = useQuery({
    queryKey: ['buddy-profiles', buddyUserIds],
    enabled: buddyUserIds.length > 0,
    queryFn: async () => {
      const { data } = await supabase.from('profiles' as any).select('user_id,display_name,username,avatar_url').in('user_id', buddyUserIds);
      return (data as any[]) || [];
    },
  });

  const upsert = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Sign in first');
      const subjects = form.subjects.split(',').map(s => s.trim()).filter(Boolean);
      const goalWithCat = form.category && form.category !== 'all' ? `[${form.category}] ${form.goal}`.trim() : form.goal;
      const payload = { user_id: user.id, goal: goalWithCat, subjects, preferred_time: form.preferred_time, city: form.city, pin_code: form.pin_code, bio: form.bio, is_active: form.is_active };
      const { error } = await supabase.from('study_buddy_profiles' as any).upsert(payload, { onConflict: 'user_id' });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['study-buddies'] });
      qc.invalidateQueries({ queryKey: ['my-buddy-profile'] });
      toast.success('Buddy profile saved');
      setView('find');
    },
    onError: (e: any) => toast.error(e.message),
  });

  const getProfile = (uid: string) => profiles.find((p: any) => p.user_id === uid);
  const buddyCategory = (b: any): string => {
    const m = ((b.goal || '') as string).match(/^\[(study|room|work|project|exam|casual)\]/i);
    return m ? m[1].toLowerCase() : 'study';
  };
  const cleanGoal = (g?: string) => (g || '').replace(/^\[(study|room|work|project|exam|casual)\]\s*/i, '');

  const visibleBuddies = useMemo(() => {
    const s = search.trim().toLowerCase();
    const f = filters;
    return buddies
      .filter((b: any) => b.user_id !== user?.id)
      .filter((b: any) => {
        if (category !== 'all' && buddyCategory(b) !== category) return false;
        if (f.city && !(b.city || '').toLowerCase().includes(f.city.toLowerCase())) return false;
        if (f.pin_code && !(b.pin_code || '').includes(f.pin_code)) return false;
        if (f.subject && !((b.subjects || []).join(' ').toLowerCase().includes(f.subject.toLowerCase()))) return false;
        if (f.time && !(b.preferred_time || '').toLowerCase().includes(f.time.toLowerCase())) return false;
        if (!s) return true;
        const p = getProfile(b.user_id);
        const hay = [
          p?.display_name, p?.username, b.goal, b.city, b.preferred_time, b.bio,
          ...(b.subjects || []),
        ].filter(Boolean).join(' ').toLowerCase();
        return hay.includes(s);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buddies, profiles, search, filters, category, user?.id]);

  // Reset pagination when filters/search change
  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [search, filters, category]);

  const activeFilterCount = Object.values(filters).filter(Boolean).length + (category !== 'all' ? 1 : 0);
  const clearAll = () => { setFilters({ city: '', pin_code: '', subject: '', time: '' }); setCategory('all'); setSearch(''); };

  const shown = visibleBuddies.slice(0, visibleCount);
  const hasMore = visibleBuddies.length > visibleCount;

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="max-w-lg mx-auto px-3 py-2 flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-base font-bold flex-1">Study Buddies 🤝</h1>
        </div>

        {/* Segmented toggle */}
        <div className="max-w-lg mx-auto px-3 pb-2">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-muted">
            <button
              onClick={() => setView('find')}
              className={`flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold transition-all ${
                view === 'find' ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground'
              }`}
            >
              <Search className="w-3.5 h-3.5" /> Find Partner
            </button>
            <button
              onClick={() => setView('profile')}
              className={`flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold transition-all ${
                view === 'profile' ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground'
              }`}
            >
              <UserCircle2 className="w-3.5 h-3.5" /> {myProfile ? 'My Profile' : 'Join'}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-3">
        {view === 'find' && (
          <>
            {/* Search + Filter */}
            <div className="flex gap-2 mb-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, goal, subject…"
                  className="h-10 pl-9 rounded-xl"
                />
              </div>
              <Button
                variant={filtersOpen || activeFilterCount > 0 ? 'default' : 'outline'}
                size="icon"
                onClick={() => setFiltersOpen((o) => !o)}
                aria-label="Filters"
                className="h-10 w-10 rounded-xl relative"
              >
                <Filter className="w-4 h-4" />
                {activeFilterCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[9px] flex items-center justify-center font-bold">{activeFilterCount}</span>
                )}
              </Button>
            </div>

            {/* Category chip row */}
            <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar -mx-1 px-1 mb-2">
              {CATEGORIES.map((c) => {
                const active = category === c.key;
                return (
                  <button
                    key={c.key}
                    onClick={() => setCategory(c.key)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition-all ${
                      active ? 'bg-accent text-accent-foreground shadow-sm' : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>

            {filtersOpen && (
              <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="mb-3 p-3 rounded-xl border border-border bg-card space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="City" value={filters.city} onChange={(e) => setFilters({ ...filters, city: e.target.value })} className="h-9 text-xs" />
                  <Input placeholder="Pin code" value={filters.pin_code} onChange={(e) => setFilters({ ...filters, pin_code: e.target.value })} className="h-9 text-xs" />
                  <Input placeholder="Subject" value={filters.subject} onChange={(e) => setFilters({ ...filters, subject: e.target.value })} className="h-9 text-xs" />
                  <Input placeholder="Preferred time" value={filters.time} onChange={(e) => setFilters({ ...filters, time: e.target.value })} className="h-9 text-xs" />
                </div>
                {activeFilterCount > 0 && (
                  <button onClick={clearAll} className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
                    <X className="w-3 h-3" /> Clear filters
                  </button>
                )}
              </motion.div>
            )}

            {!myProfile && (
              <Card className="mb-3 border-0 bg-accent/10">
                <CardContent className="p-3 flex gap-3 items-center">
                  <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5 text-accent" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold">Join as Study Buddy</p>
                    <p className="text-[11px] text-muted-foreground">Create your profile so other students can find you.</p>
                  </div>
                  <Button size="sm" onClick={() => setView('profile')}>Join</Button>
                </CardContent>
              </Card>
            )}

            {isLoading ? (
              <div className="space-y-2">{[1, 2, 3].map(i => <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />)}</div>
            ) : visibleBuddies.length === 0 ? (
              <div className="text-center py-14 px-4 rounded-2xl border border-dashed border-border bg-muted/30">
                <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-3">
                  <Users className="w-8 h-8 text-accent/60" />
                </div>
                <p className="text-sm font-bold text-foreground">No buddies match these filters</p>
                <p className="text-xs text-muted-foreground mt-1 mb-4">
                  {activeFilterCount > 0 || search ? 'Try a different search or clear filters.' : 'Be the first — tap Join to add your profile.'}
                </p>
                {(activeFilterCount > 0 || search) ? (
                  <Button size="sm" onClick={clearAll} className="gap-1.5">
                    <X className="w-3.5 h-3.5" /> Clear filters
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => setView('profile')}>Join now</Button>
                )}
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  {shown.map((b: any, i: number) => {
                    const p = getProfile(b.user_id);
                    return (
                      <motion.div key={b.id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.02, 0.3) }}>
                        <Card className="border-0 shadow-xs">
                          <CardContent className="p-3">
                            <div className="flex items-start gap-3">
                              <div className="w-11 h-11 rounded-full bg-accent/10 flex items-center justify-center overflow-hidden shrink-0">
                                {p?.avatar_url ? <img src={p.avatar_url} alt="" className="w-full h-full object-cover" /> : <span className="text-sm font-bold text-accent">{(p?.display_name || '?').charAt(0).toUpperCase()}</span>}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold truncate">{p?.display_name || 'Anonymous'}</p>
                                {b.goal && <p className="text-xs text-foreground mt-0.5">🎯 {cleanGoal(b.goal)}</p>}
                                {b.subjects?.length > 0 && <p className="text-[11px] text-muted-foreground mt-0.5">📚 {b.subjects.join(', ')}</p>}
                                {(b.city || b.preferred_time) && <p className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-2">
                                  {b.city && <span className="inline-flex items-center gap-0.5"><MapPin className="w-3 h-3" />{b.city}</span>}
                                  {b.preferred_time && <span>🕒 {b.preferred_time}</span>}
                                </p>}
                                {b.bio && <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2">{b.bio}</p>}
                              </div>
                              <Button size="sm" className="h-8 gap-1 shrink-0" onClick={() => navigate(`/student/chat-hub?to=${b.user_id}&prefill=${encodeURIComponent('Hey! Want to be study partners?')}`)}>
                                <MessageCircle className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    );
                  })}
                </div>
                {hasMore && (
                  <div className="mt-4 flex justify-center">
                    <Button variant="outline" onClick={() => setVisibleCount((c) => c + PAGE_SIZE)} className="rounded-full">
                      Load more ({visibleBuddies.length - visibleCount} more)
                    </Button>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {view === 'profile' && (
          <Card className="border-0 shadow-xs">
            <CardContent className="p-4 space-y-3">
              <div>
                <p className="text-sm font-bold">{myProfile ? 'Edit your buddy profile' : 'Join Study Buddies'}</p>
                <p className="text-[11px] text-muted-foreground">Share what you're studying — students nearby can find &amp; chat with you.</p>
              </div>
              <div>
                <label className="text-xs font-semibold">Category</label>
                <div className="flex gap-1.5 flex-wrap mt-1">
                  {CATEGORIES.filter(c => c.key !== 'all').map(c => (
                    <button
                      key={c.key}
                      onClick={() => setForm({ ...form, category: c.key })}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all ${
                        form.category === c.key ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'
                      }`}
                    >{c.label}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold">Goal</label>
                <Input value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} placeholder="e.g. UPSC 2027, JEE Prep" />
              </div>
              <div>
                <label className="text-xs font-semibold">Subjects (comma separated)</label>
                <Input value={form.subjects} onChange={(e) => setForm({ ...form, subjects: e.target.value })} placeholder="Physics, Math, GS" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold">City</label>
                  <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs font-semibold">Pin Code</label>
                  <Input value={form.pin_code} onChange={(e) => setForm({ ...form, pin_code: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold">Preferred time</label>
                <Input value={form.preferred_time} onChange={(e) => setForm({ ...form, preferred_time: e.target.value })} placeholder="Evening 6-9pm" />
              </div>
              <div>
                <label className="text-xs font-semibold">About you</label>
                <Textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className="min-h-[70px]" maxLength={300} />
              </div>
              <div className="flex items-center justify-between border-t pt-2">
                <span className="text-xs">Show profile publicly</span>
                <Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} />
              </div>
              <div className="flex gap-2 pt-1">
                <Button variant="outline" onClick={() => setView('find')} className="flex-1">Cancel</Button>
                <Button onClick={() => upsert.mutate()} disabled={upsert.isPending} className="flex-1">Save</Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <StudentBottomNav />
    </div>
  );
};

export default StudyBuddies;
