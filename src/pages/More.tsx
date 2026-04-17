import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useLibrary } from '@/hooks/useLibrary';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AdminLayout from '@/components/AdminLayout';
import { Link } from 'react-router-dom';
import { Armchair, BarChart3, Settings, LogOut, ChevronRight, BookOpen, ClipboardList, UserCheck, Moon, Bell, Plus, Loader2, Users, MessageCircle, Share2, Shield, HelpCircle, Info, MapPin, Star, Tag, Clock } from 'lucide-react';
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
  const [showListingDialog, setShowListingDialog] = useState(false);
  const [listingForm, setListingForm] = useState({ type: 'coaching', title: '', description: '', price: '', contact: '', city: '', area: '' });
  const [listingSaving, setListingSaving] = useState(false);

  const menuItems = [
    { icon: UserCheck, label: 'Student Inquiries', path: '/membership-requests', desc: 'Approve or reject student requests' },
    { icon: Armchair, label: 'Seat Management', path: '/seats', desc: 'View & manage seats' },
    { icon: BarChart3, label: 'Analytics', path: '/analytics', desc: 'Usage & revenue insights' },
    { icon: ClipboardList, label: 'Attendance History', path: '/attendance-history', desc: 'Check-in/out logs' },
    { icon: Users, label: 'Staff Management', path: '/staff', desc: 'Manage your team' },
    { icon: MessageCircle, label: 'Messages', path: '/admin/chat', desc: 'Chat with students' },
    { icon: ClipboardList, label: 'My Listings', path: '/admin/listings', desc: 'Manage your listings' },
    { icon: Tag, label: 'Expenses', path: '/admin/expenses', desc: 'Track library expenses' },
    { icon: Settings, label: 'Library Settings', path: '/settings', desc: 'Update library details' },
  ];

  const [shiftDialog, setShiftDialog] = useState(false);
  const [shifts, setShifts] = useState<any[]>([]);
  const [savingShifts, setSavingShifts] = useState(false);

  useEffect(() => {
    const libShifts = (library as any)?.shifts;
    if (Array.isArray(libShifts)) setShifts(libShifts);
  }, [library]);

  const addShiftRow = () => {
    const label = library?.business_type === 'coaching' ? `Batch ${shifts.length + 1}` : `Shift ${shifts.length + 1}`;
    setShifts([...shifts, { name: label, start: '06:00', end: '14:00' }]);
  };
  const updateShiftRow = (i: number, key: string, value: string) => {
    const next = [...shifts];
    next[i] = { ...next[i], [key]: value };
    setShifts(next);
  };
  const removeShiftRow = (i: number) => setShifts(shifts.filter((_, idx) => idx !== i));

  const saveShifts = async () => {
    if (!library) return;
    setSavingShifts(true);
    const { error } = await supabase.from('libraries').update({ shifts: shifts as any } as any).eq('id', library.id);
    setSavingShifts(false);
    if (error) { toast.error(error.message); return; }
    await queryClient.invalidateQueries({ queryKey: ['library'] });
    toast.success('Shifts saved');
    setShiftDialog(false);
  };

  const { data: notices } = useQuery({
    queryKey: ['admin-notices', library?.id],
    queryFn: async () => {
      if (!library || !user) return [];
      const { data } = await supabase.from('notifications').select('*').eq('type', 'notice').order('created_at', { ascending: false }).limit(10);
      return data || [];
    },
    enabled: !!library && !!user,
  });

  const sendNotice = async () => {
    if (!library || !noticeForm.title || !noticeForm.message) return;
    setSending(true);
    const { data: memberships } = await supabase.from('student_memberships').select('student_user_id').eq('library_id', library.id).eq('status', 'approved');
    if (!memberships || memberships.length === 0) { toast.error('No approved students'); setSending(false); return; }
    const notifications = memberships.map(m => ({ user_id: m.student_user_id, title: `📢 ${noticeForm.title}`, message: `${library.name}: ${noticeForm.message}`, type: 'notice' }));
    const { error } = await supabase.from('notifications').insert(notifications);
    setSending(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`Notice sent to ${memberships.length} students`);
    setNoticeDialog(false);
    setNoticeForm({ title: '', message: '' });
    queryClient.invalidateQueries({ queryKey: ['admin-notices'] });
  };

  const createListing = async () => {
    if (!user || !listingForm.title.trim()) return;
    setListingSaving(true);
    const { error } = await supabase.from('listings').insert({
      user_id: user.id, type: listingForm.type, title: listingForm.title,
      description: listingForm.description || null, price: listingForm.price ? parseFloat(listingForm.price) : null,
      contact: listingForm.contact || null, city: listingForm.city || null, area: listingForm.area || null,
    } as any);
    setListingSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success('Listing created!');
    setShowListingDialog(false);
    setListingForm({ type: 'coaching', title: '', description: '', price: '', contact: '', city: '', area: '' });
  };

  return (
    <AdminLayout title="More">
      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Library Board - 4 Sections */}
        <Card className="border-0 shadow-sm mb-6 overflow-hidden">
          <CardContent className="p-0">
            {/* Section 1: Identity */}
            <div className="p-4 flex items-center gap-4 border-b border-border">
              <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center shrink-0">
                <BookOpen className="w-7 h-7 text-primary-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="font-bold text-foreground">{library?.name ?? 'My Library'}</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {library?.business_type === 'coaching' ? 'Coaching Center' : 'Library'} · {library?.total_seats} seats
                </p>
              </div>
            </div>
            {/* Section 2: Features */}
            <div className="p-4 border-b border-border">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Features</p>
              <div className="flex flex-wrap gap-2">
                <span className="text-xs bg-accent/10 text-accent px-2.5 py-1 rounded-full">{library?.pricing_model || 'Monthly'} Pricing</span>
                {library?.hourly_rate ? <span className="text-xs bg-muted text-muted-foreground px-2.5 py-1 rounded-full">₹{library.hourly_rate}/hr</span> : null}
                {library?.monthly_rate ? <span className="text-xs bg-muted text-muted-foreground px-2.5 py-1 rounded-full">₹{library.monthly_rate}/mo</span> : null}
                {library?.opening_time && (
                  <span className="text-xs bg-muted text-muted-foreground px-2.5 py-1 rounded-full flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {library.opening_time} - {library.closing_time}
                  </span>
                )}
              </div>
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
              <div className="flex items-center gap-2"><Bell className="w-4 h-4 text-accent" /><span className="font-medium text-foreground text-sm">Notice Board</span></div>
              <Button variant="outline" size="sm" className="gap-1 h-8" onClick={() => setNoticeDialog(true)}><Plus className="w-3 h-3" /> Send</Button>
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
            ) : <p className="text-xs text-muted-foreground">No notices sent yet</p>}
          </CardContent>
        </Card>

        {/* Menu Items */}
        <div className="space-y-2 mb-6">
          {menuItems.map(({ icon: Icon, label, path, desc }) => (
            <Link key={label + path} to={path}>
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

        {/* About */}
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">About</h2>
        <Card className="border-0 shadow-sm mb-4">
          <CardContent className="p-0 divide-y divide-border">
            <button onClick={() => {
              if (navigator.share) navigator.share({ title: 'Navadhyay', text: 'Manage your library with Navadhyay', url: window.location.origin });
              else { navigator.clipboard.writeText(window.location.origin); toast.success('Link copied!'); }
            }} className="w-full p-4 flex items-center gap-3 hover:bg-muted/50 transition-colors">
              <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center"><Share2 className="w-4 h-4 text-blue-600" /></div>
              <span className="text-sm font-medium text-foreground flex-1 text-left">Share App</span>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </button>
            <div className="p-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-accent/10 flex items-center justify-center"><Info className="w-4 h-4 text-accent" /></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">Navadhyay</p>
                <p className="text-xs text-muted-foreground">Version 1.0.0</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Legal */}
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Legal</h2>
        <Card className="border-0 shadow-sm mb-4">
          <CardContent className="p-0 divide-y divide-border">
            <Link to="/student/privacy" className="p-4 flex items-center gap-3 hover:bg-muted/50 transition-colors">
              <div className="w-9 h-9 rounded-lg bg-purple-500/10 flex items-center justify-center"><Shield className="w-4 h-4 text-purple-600" /></div>
              <span className="text-sm font-medium text-foreground flex-1">Privacy Policy & Terms</span>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </Link>
          </CardContent>
        </Card>

        {/* Feedback & FAQ */}
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Feedback & Help</h2>
        <Card className="border-0 shadow-sm mb-6">
          <CardContent className="p-0 divide-y divide-border">
            <Link to="/admin/feedback" className="p-4 flex items-center gap-3 hover:bg-muted/50 transition-colors">
              <div className="w-9 h-9 rounded-lg bg-green-500/10 flex items-center justify-center"><HelpCircle className="w-4 h-4 text-green-600" /></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">Send Feedback</p>
                <p className="text-xs text-muted-foreground">Suggest improvements & see fixed bugs</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </Link>
            <Link to="/student/faq" className="p-4 flex items-center gap-3 hover:bg-muted/50 transition-colors">
              <div className="w-9 h-9 rounded-lg bg-accent/10 flex items-center justify-center"><Info className="w-4 h-4 text-accent" /></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">FAQ</p>
                <p className="text-xs text-muted-foreground">Frequently asked questions</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </Link>
          </CardContent>
        </Card>

        <Button variant="outline" className="w-full h-12 text-destructive border-destructive/20 hover:bg-destructive/5" onClick={signOut}>
          <LogOut className="w-4 h-4 mr-2" /> Sign Out
        </Button>

        {/* Floating actions: Shift In Time */}
        <button onClick={() => setShiftDialog(true)}
          className="fixed bottom-24 right-4 w-14 h-14 rounded-full bg-accent text-accent-foreground shadow-lg flex items-center justify-center hover:scale-105 transition-transform active:scale-95 z-20"
          aria-label="Shift In Time">
          <Clock className="w-6 h-6" />
        </button>

        {/* Shift In Time Dialog */}
        <Dialog open={shiftDialog} onOpenChange={setShiftDialog}>
          <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Shift In Time</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 mt-2">
              <p className="text-xs text-muted-foreground">
                {library?.business_type === 'coaching' ? 'Configure batches with custom names like "Special Batch"' : 'Configure shifts with custom names like "Morning Shift"'}
              </p>
              {shifts.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">No shifts yet. Add one below.</p>
              ) : (
                <div className="space-y-2">
                  {shifts.map((s: any, i: number) => (
                    <div key={i} className="p-3 rounded-xl bg-muted/40 space-y-2">
                      <Input value={s.name || ''} onChange={(e) => updateShiftRow(i, 'name', e.target.value)} placeholder="Shift name (e.g., Special Batch)" className="h-9 text-sm" />
                      <div className="flex items-center gap-2">
                        <Input type="time" value={s.start || '06:00'} onChange={(e) => updateShiftRow(i, 'start', e.target.value)} className="h-9 flex-1" />
                        <span className="text-xs text-muted-foreground">to</span>
                        <Input type="time" value={s.end || '14:00'} onChange={(e) => updateShiftRow(i, 'end', e.target.value)} className="h-9 flex-1" />
                        <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive shrink-0" onClick={() => removeShiftRow(i)}>
                          <Plus className="w-4 h-4 rotate-45" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <Button variant="outline" size="sm" className="w-full gap-1" onClick={addShiftRow}>
                <Plus className="w-3 h-3" /> Add {library?.business_type === 'coaching' ? 'Batch' : 'Shift'}
              </Button>
              <Button className="w-full" onClick={saveShifts} disabled={savingShifts}>
                {savingShifts ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Shifts'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialogs */}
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

        <Dialog open={showListingDialog} onOpenChange={setShowListingDialog}>
          <DialogContent className="max-w-sm">
            <DialogHeader><DialogTitle>Create Listing</DialogTitle></DialogHeader>
            <div className="space-y-3 mt-2">
              <div>
                <Label>Type</Label>
                <Select value={listingForm.type} onValueChange={v => setListingForm({ ...listingForm, type: v })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="coaching">📚 Coaching</SelectItem>
                    <SelectItem value="library">📖 Library Branch</SelectItem>
                    <SelectItem value="pg">🏠 PG</SelectItem>
                    <SelectItem value="hostel">🏨 Hostel</SelectItem>
                    <SelectItem value="room_rent">🏡 Room</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Title *</Label><Input value={listingForm.title} onChange={e => setListingForm({ ...listingForm, title: e.target.value })} placeholder="Listing title" className="mt-1" /></div>
              <div><Label>Description</Label><Textarea value={listingForm.description} onChange={e => setListingForm({ ...listingForm, description: e.target.value })} placeholder="Details..." className="mt-1" rows={2} /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label>Price (₹)</Label><Input type="number" value={listingForm.price} onChange={e => setListingForm({ ...listingForm, price: e.target.value })} className="mt-1" /></div>
                <div><Label>Contact</Label><Input value={listingForm.contact} onChange={e => setListingForm({ ...listingForm, contact: e.target.value })} className="mt-1" /></div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label>City</Label><Input value={listingForm.city} onChange={e => setListingForm({ ...listingForm, city: e.target.value })} className="mt-1" /></div>
                <div><Label>Area</Label><Input value={listingForm.area} onChange={e => setListingForm({ ...listingForm, area: e.target.value })} className="mt-1" /></div>
              </div>
              <Button className="w-full" onClick={createListing} disabled={listingSaving || !listingForm.title.trim()}>
                {listingSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Listing'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default More;
