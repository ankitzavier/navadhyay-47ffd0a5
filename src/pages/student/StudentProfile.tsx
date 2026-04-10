import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { LogOut, User, BookOpen, ArrowLeft, Edit2, Loader2, Moon, Share2, Copy, Shield, Sparkles } from 'lucide-react';
import StudentBottomNav from '@/components/StudentBottomNav';
import { QRCodeSVG } from 'qrcode.react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { triggerHaptic } from '@/hooks/usePullToRefresh';

const StudentProfile = () => {
  const { profile, user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    display_name: profile?.display_name || '',
    class_name: (profile as any)?.class_name || '',
    course: (profile as any)?.course || '',
    college_name: (profile as any)?.college_name || '',
    city: (profile as any)?.city || '',
    pin_code: (profile as any)?.pin_code || '',
  });

  const { data: memberships } = useQuery({
    queryKey: ['student-memberships', user?.id],
    queryFn: async () => {
      const { data } = await supabase.from('student_memberships').select('*, libraries(name, address)').eq('student_user_id', user!.id);
      return data || [];
    },
    enabled: !!user,
  });

  const saveProfile = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from('profiles').update({
      display_name: editForm.display_name || null,
      class_name: editForm.class_name || null,
      course: editForm.course || null,
      college_name: editForm.college_name || null,
      city: editForm.city || null,
      pin_code: editForm.pin_code || null,
    }).eq('user_id', user.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success('Profile updated!');
    setEditOpen(false);
    window.location.reload();
  };

  const profileDetails = [
    { label: 'Account Type', value: 'Student' },
    { label: 'Class', value: (profile as any)?.class_name },
    { label: 'Course', value: (profile as any)?.course },
    { label: 'College / School', value: (profile as any)?.college_name },
    { label: 'City', value: (profile as any)?.city },
    { label: 'Pin Code', value: (profile as any)?.pin_code },
    { label: 'Member Since', value: user?.created_at ? new Date(user.created_at).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : '-' },
  ].filter(d => d.value);

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6 max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground">Profile</h1>
        </div>

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-0 shadow-md mb-6">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4 mb-4">
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="" className="w-16 h-16 rounded-full object-cover" />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center"><User className="w-7 h-7 text-accent" /></div>
                )}
                <div className="flex-1">
                  <h2 className="text-lg font-semibold text-foreground">{profile?.display_name || 'Student'}</h2>
                  <div className="flex items-center gap-1 mt-0.5">
                    <Shield className="w-3 h-3 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">Email hidden for privacy</p>
                  </div>
                </div>
                <Button variant="outline" size="icon" onClick={() => setEditOpen(true)}><Edit2 className="w-4 h-4" /></Button>
              </div>
              <div className="space-y-3">
                {profileDetails.map(d => (
                  <div key={d.label} className="p-4 rounded-xl bg-muted/50">
                    <p className="text-xs text-muted-foreground">{d.label}</p>
                    <p className="font-medium text-foreground">{d.value}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Motivational Section */}
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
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

        {memberships && memberships.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">My Memberships</h2>
            <div className="space-y-3 mb-6">
              {memberships.map((m: any) => (
                <Card key={m.id} className="border-0 shadow-sm">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-accent" />
                        <span className="font-medium text-foreground">{m.libraries?.name || 'Library'}</span>
                      </div>
                      <Badge variant={m.status === 'approved' ? 'default' : 'secondary'} className="text-[10px]">{m.status}</Badge>
                    </div>
                    {m.status === 'approved' && (
                      <div className="flex flex-col items-center py-3 bg-muted/30 rounded-xl">
                        <QRCodeSVG value={m.unique_code} size={120} />
                        <p className="text-xs font-mono text-muted-foreground mt-2">#{m.unique_code}</p>
                      </div>
                    )}
                    {m.status === 'pending' && <p className="text-xs text-muted-foreground">⏳ Waiting for library admin approval</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          </motion.div>
        )}

        {/* Dark Mode */}
        <Card className="border-0 shadow-sm mb-4">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center"><Moon className="w-4 h-4 text-foreground" /></div>
              <span className="text-sm font-medium text-foreground">Dark Mode</span>
            </div>
            <Switch checked={theme === 'dark'} onCheckedChange={toggleTheme} />
          </CardContent>
        </Card>

        {/* Referral Section */}
        <Card className="border-0 shadow-sm mb-4">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Share2 className="w-4 h-4 text-accent" />
              <span className="font-semibold text-sm text-foreground">Invite Friends</span>
            </div>
            <p className="text-xs text-muted-foreground mb-3">Share your referral code — both you and your friend get a level boost! 🎉</p>
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-muted rounded-xl px-4 py-3 font-mono text-sm text-foreground tracking-wider text-center">
                {(profile as any)?.referral_code || '--------'}
              </div>
              <Button variant="outline" size="icon" onClick={() => {
                const code = (profile as any)?.referral_code;
                if (code) {
                  navigator.clipboard.writeText(`Join Navadhyay with my code: ${code}\nhttps://navadhyay.lovable.app/auth?ref=${code}`);
                  triggerHaptic();
                  toast.success('Referral link copied!');
                }
              }}>
                <Copy className="w-4 h-4" />
              </Button>
            </div>
            {(profile as any)?.referral_count > 0 && (
              <p className="text-xs text-accent mt-2 font-medium">🎯 {(profile as any).referral_count} friends joined!</p>
            )}
          </CardContent>
        </Card>

        <Button variant="destructive" className="w-full" onClick={signOut}>
          <LogOut className="w-4 h-4 mr-2" /> Sign Out
        </Button>
      </div>

      {/* Edit Profile Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Edit Profile</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div><Label>Display Name</Label><Input value={editForm.display_name} onChange={e => setEditForm({ ...editForm, display_name: e.target.value })} className="mt-1" /></div>
            <div><Label>Class</Label><Input placeholder="e.g., 12th, B.Tech 3rd Year" value={editForm.class_name} onChange={e => setEditForm({ ...editForm, class_name: e.target.value })} className="mt-1" /></div>
            <div><Label>Course</Label><Input placeholder="e.g., Science, CSE" value={editForm.course} onChange={e => setEditForm({ ...editForm, course: e.target.value })} className="mt-1" /></div>
            <div><Label>College / School</Label><Input placeholder="Institution name" value={editForm.college_name} onChange={e => setEditForm({ ...editForm, college_name: e.target.value })} className="mt-1" /></div>
            <div><Label>City</Label><Input placeholder="Your city" value={editForm.city} onChange={e => setEditForm({ ...editForm, city: e.target.value })} className="mt-1" /></div>
            <div><Label>Pin Code</Label><Input placeholder="e.g., 110001" value={editForm.pin_code} onChange={e => setEditForm({ ...editForm, pin_code: e.target.value })} className="mt-1" /></div>
            <Button className="w-full" onClick={saveProfile} disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Changes'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <StudentBottomNav />
    </div>
  );
};

export default StudentProfile;
