import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { ArrowLeft, Users, MessageCircle, Plus, Sparkles, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import StudentBottomNav from '@/components/StudentBottomNav';
import { motion } from 'framer-motion';

const StudyBuddies = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState({ goal: '', subjects: '', preferred_time: '', city: '', pin_code: '', bio: '', is_active: true });

  const { data: buddies = [], isLoading } = useQuery({
    queryKey: ['study-buddies'],
    queryFn: async () => {
      const { data } = await supabase.from('study_buddy_profiles' as any).select('*').eq('is_active', true).order('updated_at', { ascending: false }).limit(50);
      return (data as any[]) || [];
    },
  });

  const { data: myProfile } = useQuery({
    queryKey: ['my-buddy-profile', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from('study_buddy_profiles' as any).select('*').eq('user_id', user!.id).maybeSingle();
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
      const payload = { user_id: user.id, goal: form.goal, subjects, preferred_time: form.preferred_time, city: form.city, pin_code: form.pin_code, bio: form.bio, is_active: form.is_active };
      const { error } = await supabase.from('study_buddy_profiles' as any).upsert(payload, { onConflict: 'user_id' });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['study-buddies'] });
      qc.invalidateQueries({ queryKey: ['my-buddy-profile'] });
      toast.success('Buddy profile saved');
      setEditorOpen(false);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const openEditor = () => {
    if (myProfile) {
      setForm({
        goal: myProfile.goal || '',
        subjects: (myProfile.subjects || []).join(', '),
        preferred_time: myProfile.preferred_time || '',
        city: myProfile.city || '',
        pin_code: myProfile.pin_code || '',
        bio: myProfile.bio || '',
        is_active: myProfile.is_active ?? true,
      });
    }
    setEditorOpen(true);
  };

  const getProfile = (uid: string) => profiles.find((p: any) => p.user_id === uid);

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur border-b border-border px-3 py-2 flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
        <h1 className="text-base font-bold flex-1">Study Buddies 🤝</h1>
        <Button size="sm" className="h-8 gap-1" onClick={openEditor}>
          <Plus className="w-3.5 h-3.5" /> {myProfile ? 'Edit' : 'Join'}
        </Button>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-3">
        <Card className="mb-3 border-0 bg-accent/5">
          <CardContent className="p-3 flex gap-2 items-start">
            <Sparkles className="w-4 h-4 text-accent shrink-0 mt-0.5" />
            <p className="text-xs text-foreground">Find a study partner near you. Share your goal, subjects, and preferred time — connect via chat.</p>
          </CardContent>
        </Card>

        {isLoading ? (
          <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />)}</div>
        ) : buddies.length === 0 ? (
          <div className="text-center py-16">
            <Users className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm font-semibold">No buddies yet</p>
            <p className="text-xs text-muted-foreground mt-1">Be the first — tap Join to add your profile.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {buddies.filter((b: any) => b.user_id !== user?.id).map((b: any, i: number) => {
              const p = getProfile(b.user_id);
              return (
                <motion.div key={b.id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                  <Card className="border-0 shadow-sm">
                    <CardContent className="p-3">
                      <div className="flex items-start gap-3">
                        <div className="w-11 h-11 rounded-full bg-accent/10 flex items-center justify-center overflow-hidden shrink-0">
                          {p?.avatar_url ? <img src={p.avatar_url} alt="" className="w-full h-full object-cover" /> : <span className="text-sm font-bold text-accent">{(p?.display_name || '?').charAt(0).toUpperCase()}</span>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold truncate">{p?.display_name || 'Anonymous'}</p>
                          {b.goal && <p className="text-xs text-foreground mt-0.5">🎯 {b.goal}</p>}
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
        )}
      </div>

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{myProfile ? 'Edit buddy profile' : 'Join Study Buddies'}</DialogTitle></DialogHeader>
          <div className="space-y-3">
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
            <Button onClick={() => upsert.mutate()} disabled={upsert.isPending} className="w-full">Save</Button>
          </div>
        </DialogContent>
      </Dialog>

      <StudentBottomNav />
    </div>
  );
};

export default StudyBuddies;
