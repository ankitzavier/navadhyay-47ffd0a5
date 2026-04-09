import { useState, useRef, useCallback } from 'react';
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
import { LogOut, User, BookOpen, ArrowLeft, Edit2, Loader2, IdCard, Download, Moon, Share2, Copy } from 'lucide-react';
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
  const [idCardOpen, setIdCardOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const idCardRef = useRef<HTMLDivElement>(null);
  const [editForm, setEditForm] = useState({
    display_name: profile?.display_name || '',
    class_name: (profile as any)?.class_name || '',
    course: (profile as any)?.course || '',
    college_name: (profile as any)?.college_name || '',
    city: (profile as any)?.city || '',
  });

  const downloadIdCard = useCallback(async () => {
    const el = idCardRef.current;
    if (!el) return;
    try {
      const canvas = document.createElement('canvas');
      const scale = 3;
      canvas.width = el.offsetWidth * scale;
      canvas.height = el.offsetHeight * scale;
      const ctx = canvas.getContext('2d')!;
      ctx.scale(scale, scale);

      // Background gradient
      const grad = ctx.createLinearGradient(0, 0, el.offsetWidth, el.offsetHeight);
      grad.addColorStop(0, '#1a1a2e');
      grad.addColorStop(1, '#16213e');
      ctx.fillStyle = grad;
      ctx.roundRect(0, 0, el.offsetWidth, el.offsetHeight, 16);
      ctx.fill();

      // Header bar
      ctx.fillStyle = '#e94560';
      ctx.fillRect(0, 0, el.offsetWidth, 6);

      // Title
      ctx.fillStyle = '#e94560';
      ctx.font = 'bold 11px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('NAVADHYAY', el.offsetWidth / 2, 28);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '8px system-ui';
      ctx.fillText('STUDENT IDENTITY CARD', el.offsetWidth / 2, 40);

      // Avatar circle
      const avatarY = 60;
      const avatarR = 30;
      const centerX = el.offsetWidth / 2;

      if (profile?.avatar_url) {
        try {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject();
            img.src = profile.avatar_url!;
          });
          ctx.save();
          ctx.beginPath();
          ctx.arc(centerX, avatarY + avatarR, avatarR, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(img, centerX - avatarR, avatarY, avatarR * 2, avatarR * 2);
          ctx.restore();
        } catch {
          drawAvatarFallback(ctx, centerX, avatarY, avatarR);
        }
      } else {
        drawAvatarFallback(ctx, centerX, avatarY, avatarR);
      }

      // Name
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(profile?.display_name || 'Student', centerX, avatarY + avatarR * 2 + 20);

      // Details
      ctx.font = '9px system-ui';
      ctx.fillStyle = '#94a3b8';
      let detailY = avatarY + avatarR * 2 + 36;
      const details = [
        (profile as any)?.class_name && `Class: ${(profile as any).class_name}`,
        (profile as any)?.course && `Course: ${(profile as any).course}`,
        (profile as any)?.college_name,
        (profile as any)?.city,
      ].filter(Boolean);
      for (const d of details) {
        ctx.fillText(d, centerX, detailY);
        detailY += 14;
      }

      // QR Code
      const qrCanvas = el.querySelector('canvas') || el.querySelector('svg');
      if (qrCanvas) {
        const svgEl = el.querySelector('svg[data-qr]');
        if (svgEl) {
          const svgData = new XMLSerializer().serializeToString(svgEl);
          const svgBlob = new Blob([svgData], { type: 'image/svg+xml' });
          const url = URL.createObjectURL(svgBlob);
          const img = new Image();
          await new Promise<void>((res) => { img.onload = () => res(); img.src = url; });
          ctx.drawImage(img, centerX - 40, detailY + 4, 80, 80);
          URL.revokeObjectURL(url);
          detailY += 88;
        }
      }

      // Email
      ctx.fillStyle = '#64748b';
      ctx.font = '7px system-ui';
      ctx.fillText(user?.email || '', centerX, el.offsetHeight - 12);

      const link = document.createElement('a');
      link.download = `navadhyay-id-${(profile?.display_name || 'student').replace(/\s+/g, '-').toLowerCase()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      toast.success('ID Card downloaded!');
    } catch {
      toast.error('Failed to generate ID card');
    }
  }, [profile, user]);

  function drawAvatarFallback(ctx: CanvasRenderingContext2D, cx: number, y: number, r: number) {
    ctx.fillStyle = '#e94560';
    ctx.beginPath();
    ctx.arc(cx, y + r, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((profile?.display_name || 'S').charAt(0).toUpperCase(), cx, y + r);
    ctx.textBaseline = 'alphabetic';
  }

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

        <div className="flex gap-3 mb-4">
          <Button variant="outline" className="flex-1 gap-2" onClick={() => setIdCardOpen(true)}>
            <IdCard className="w-4 h-4" /> My ID Card
          </Button>
        </div>

        <Button variant="destructive" className="w-full" onClick={signOut}>
          <LogOut className="w-4 h-4 mr-2" /> Sign Out
        </Button>

        {/* ID Card Dialog */}
        <Dialog open={idCardOpen} onOpenChange={setIdCardOpen}>
          <DialogContent className="max-w-xs">
            <DialogHeader><DialogTitle>Your ID Card</DialogTitle></DialogHeader>
            <div ref={idCardRef} className="rounded-2xl overflow-hidden" style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' }}>
              <div className="h-1.5 bg-[#e94560]" />
              <div className="p-5 text-center space-y-3">
                <div>
                  <p className="text-[11px] font-bold tracking-widest text-[#e94560]">NAVADHYAY</p>
                  <p className="text-[8px] text-slate-400 tracking-wider">STUDENT IDENTITY CARD</p>
                </div>
                <div className="flex justify-center">
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt="" className="w-16 h-16 rounded-full object-cover border-2 border-[#e94560]" />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-[#e94560] flex items-center justify-center text-white text-xl font-bold">
                      {(profile?.display_name || 'S').charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="text-white font-bold text-base">{profile?.display_name || 'Student'}</h3>
                  <div className="space-y-0.5 mt-1">
                    {(profile as any)?.class_name && <p className="text-slate-400 text-[10px]">Class: {(profile as any).class_name}</p>}
                    {(profile as any)?.course && <p className="text-slate-400 text-[10px]">{(profile as any).course}</p>}
                    {(profile as any)?.college_name && <p className="text-slate-400 text-[10px]">{(profile as any).college_name}</p>}
                    {(profile as any)?.city && <p className="text-slate-400 text-[10px]">{(profile as any).city}</p>}
                  </div>
                </div>
                <div className="flex justify-center pt-1">
                  <QRCodeSVG data-qr value={`navadhyay:student:${user?.id || ''}`} size={80} bgColor="transparent" fgColor="#ffffff" />
                </div>
                <p className="text-[7px] text-slate-500">{user?.email}</p>
              </div>
            </div>
            <Button className="w-full gap-2 mt-2" onClick={downloadIdCard}>
              <Download className="w-4 h-4" /> Download as Image
            </Button>
          </DialogContent>
        </Dialog>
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
