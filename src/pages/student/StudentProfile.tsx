import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { LogOut, User, BookOpen, ArrowLeft, Edit2, Loader2, IdCard, Download } from 'lucide-react';
import StudentBottomNav from '@/components/StudentBottomNav';
import { QRCodeSVG } from 'qrcode.react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

const StudentProfile = () => {
  const { profile, user, signOut } = useAuth();
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    display_name: profile?.display_name || '',
    class_name: (profile as any)?.class_name || '',
    course: (profile as any)?.course || '',
    college_name: (profile as any)?.college_name || '',
    city: (profile as any)?.city || '',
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
    }).eq('user_id', user.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success('Profile updated!');
    setEditOpen(false);
    window.location.reload();
  };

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
                  <p className="text-sm text-muted-foreground">{user?.email}</p>
                </div>
                <Button variant="outline" size="icon" onClick={() => setEditOpen(true)}><Edit2 className="w-4 h-4" /></Button>
              </div>
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-muted/50">
                  <p className="text-xs text-muted-foreground">Account Type</p>
                  <p className="font-medium text-foreground">Student</p>
                </div>
                {(profile as any)?.class_name && (
                  <div className="p-4 rounded-xl bg-muted/50">
                    <p className="text-xs text-muted-foreground">Class</p>
                    <p className="font-medium text-foreground">{(profile as any).class_name}</p>
                  </div>
                )}
                {(profile as any)?.course && (
                  <div className="p-4 rounded-xl bg-muted/50">
                    <p className="text-xs text-muted-foreground">Course</p>
                    <p className="font-medium text-foreground">{(profile as any).course}</p>
                  </div>
                )}
                {(profile as any)?.college_name && (
                  <div className="p-4 rounded-xl bg-muted/50">
                    <p className="text-xs text-muted-foreground">College / School</p>
                    <p className="font-medium text-foreground">{(profile as any).college_name}</p>
                  </div>
                )}
                {(profile as any)?.city && (
                  <div className="p-4 rounded-xl bg-muted/50">
                    <p className="text-xs text-muted-foreground">City</p>
                    <p className="font-medium text-foreground">{(profile as any).city}</p>
                  </div>
                )}
                <div className="p-4 rounded-xl bg-muted/50">
                  <p className="text-xs text-muted-foreground">Member Since</p>
                  <p className="font-medium text-foreground">{user?.created_at ? new Date(user.created_at).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : '-'}</p>
                </div>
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
