import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useLibrary } from '@/hooks/useLibrary';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AdminLayout from '@/components/AdminLayout';
import { Link } from 'react-router-dom';
import { Armchair, BarChart3, Settings, LogOut, ChevronRight, BookOpen, ClipboardList, UserCheck, Moon, Bell, Plus, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useQuery, useQueryClient } from '@tanstack/react-query';

const More = () => {
  const { signOut, user } = useAuth();
  const { data: library } = useLibrary();
  const { theme, toggleTheme } = useTheme();
  const queryClient = useQueryClient();
  const [noticeDialog, setNoticeDialog] = useState(false);
  const [noticeForm, setNoticeForm] = useState({ title: '', message: '' });
  const [sending, setSending] = useState(false);

  const menuItems = [
    { icon: UserCheck, label: 'Membership Requests', path: '/membership-requests', desc: 'Approve or reject student requests' },
    { icon: Armchair, label: 'Seat Management', path: '/seats', desc: 'View & manage seats' },
    { icon: BarChart3, label: 'Analytics', path: '/analytics', desc: 'Usage & revenue insights' },
    { icon: ClipboardList, label: 'Attendance History', path: '/attendance-history', desc: 'Check-in/out logs' },
    { icon: Settings, label: 'Library Settings', path: '/settings', desc: 'Update library details' },
  ];

  // Fetch notices sent by this admin
  const { data: notices } = useQuery({
    queryKey: ['admin-notices', library?.id],
    queryFn: async () => {
      if (!library || !user) return [];
      const { data } = await supabase.from('notifications').select('*')
        .eq('type', 'notice').order('created_at', { ascending: false }).limit(10);
      return data || [];
    },
    enabled: !!library && !!user,
  });

  const sendNotice = async () => {
    if (!library || !noticeForm.title || !noticeForm.message) return;
    setSending(true);
    // Get all approved student memberships for this library
    const { data: memberships } = await supabase.from('student_memberships').select('student_user_id').eq('library_id', library.id).eq('status', 'approved');
    if (!memberships || memberships.length === 0) {
      toast.error('No approved students to notify');
      setSending(false);
      return;
    }
    const notifications = memberships.map(m => ({
      user_id: m.student_user_id,
      title: `📢 ${noticeForm.title}`,
      message: `${library.name}: ${noticeForm.message}`,
      type: 'notice',
    }));
    const { error } = await supabase.from('notifications').insert(notifications);
    setSending(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`Notice sent to ${memberships.length} students`);
    setNoticeDialog(false);
    setNoticeForm({ title: '', message: '' });
    queryClient.invalidateQueries({ queryKey: ['admin-notices'] });
  };

  return (
    <AdminLayout title="More">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <Card className="border-0 shadow-sm mb-6">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center">
              <BookOpen className="w-7 h-7 text-primary-foreground" />
            </div>
            <div>
              <h2 className="font-bold text-foreground">{library?.name ?? 'My Library'}</h2>
              <p className="text-sm text-muted-foreground">{library?.address || 'No address set'}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{library?.total_seats} seats · {library?.pricing_model} pricing</p>
            </div>
          </CardContent>
        </Card>

        {/* Dark Mode Toggle */}
        <Card className="border-0 shadow-sm mb-4">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center"><Moon className="w-5 h-5 text-foreground" /></div>
              <span className="font-medium text-foreground text-sm">Dark Mode</span>
            </div>
            <Switch checked={theme === 'dark'} onCheckedChange={toggleTheme} />
          </CardContent>
        </Card>

        {/* Notice Board */}
        <Card className="border-0 shadow-sm mb-4">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-accent" />
                <span className="font-medium text-foreground text-sm">Notice Board</span>
              </div>
              <Button variant="outline" size="sm" className="gap-1 h-8" onClick={() => setNoticeDialog(true)}>
                <Plus className="w-3 h-3" /> Send Notice
              </Button>
            </div>
            {notices && notices.length > 0 ? (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {notices.slice(0, 5).map((n: any) => (
                  <div key={n.id} className="p-2.5 rounded-lg bg-muted/50 text-xs">
                    <p className="font-medium text-foreground">{n.title}</p>
                    <p className="text-muted-foreground mt-0.5">{n.message}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No notices sent yet</p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-2 mb-6">
          {menuItems.map(({ icon: Icon, label, path, desc }) => (
            <Link key={path} to={path}>
              <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center"><Icon className="w-5 h-5 text-accent" /></div>
                  <div className="flex-1"><p className="font-medium text-foreground text-sm">{label}</p><p className="text-xs text-muted-foreground">{desc}</p></div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        <Button variant="outline" className="w-full h-12 text-destructive border-destructive/20 hover:bg-destructive/5" onClick={signOut}>
          <LogOut className="w-4 h-4 mr-2" /> Sign Out
        </Button>

        {/* Send Notice Dialog */}
        <Dialog open={noticeDialog} onOpenChange={setNoticeDialog}>
          <DialogContent className="max-w-sm">
            <DialogHeader><DialogTitle>Send Notice to Students</DialogTitle></DialogHeader>
            <div className="space-y-3 mt-2">
              <Input placeholder="Notice title" value={noticeForm.title} onChange={e => setNoticeForm({ ...noticeForm, title: e.target.value })} />
              <Textarea placeholder="Notice message..." value={noticeForm.message} onChange={e => setNoticeForm({ ...noticeForm, message: e.target.value })} rows={3} />
              <Button className="w-full" onClick={sendNotice} disabled={sending || !noticeForm.title || !noticeForm.message}>
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send to All Students'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default More;
