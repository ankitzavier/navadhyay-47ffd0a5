import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import AdminLayout from '@/components/AdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Search, Trash2, Eye, Copy, Loader2, MessageCircle, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { ListingTypePicker, ListingPickerType } from '@/components/ListingTypePicker';
import { ListingFormDialog } from '@/components/ListingFormDialog';
import { FeedSkeletonList } from '@/components/ContentSkeleton';

const CATEGORIES = [
  { value: 'library', label: '📖 Library' },
  { value: 'pg', label: '🏠 PG' },
  { value: 'hostel', label: '🏨 Hostel' },
  { value: 'school', label: '🏫 School' },
  { value: 'staff', label: '👨‍🏫 Staff / Teacher' },
  { value: 'notes_books', label: '📝 Notes & Books' },
  { value: 'service', label: '🛎️ Service' },
  { value: 'equipment', label: '🪑 Equipment' },
  { value: 'room_rent', label: '🏡 Room Rent' },
  { value: 'home_tuition', label: '🎓 Home Tuition' },
];

interface Listing {
  id: string;
  title: string;
  type: string;
  description: string | null;
  price: number | null;
  city: string | null;
  area: string | null;
  access_code: string;
  user_id: string;
  contact: string | null;
  created_at: string | null;
}

const AdminListings = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [codeSearch, setCodeSearch] = useState('');
  const [selected, setSelected] = useState<Listing | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [showInquiries, setShowInquiries] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    type: 'staff',
    title: '',
    description: '',
    price: '',
    contact: '',
    city: '',
    area: '',
    tags: '', // comma-separated extras
  });

  const resetForm = () => setForm({ type: 'staff', title: '', description: '', price: '', contact: '', city: '', area: '', tags: '' });

  const { data: listings, isLoading } = useQuery({
    queryKey: ['admin-listings', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase.from('listings').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
      return (data || []) as Listing[];
    },
    enabled: !!user,
  });

  // Inquiries: messages received about listings
  const { data: inquiries } = useQuery({
    queryKey: ['listing-inquiries', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase.from('messages').select('*').eq('receiver_id', user.id).order('created_at', { ascending: false }).limit(50);
      if (!data) return [];
      const senderIds = [...new Set(data.map(d => d.sender_id))];
      const { data: profiles } = await supabase.from('profiles').select('user_id, display_name, avatar_url, username').in('user_id', senderIds);
      const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));
      return data.map(d => ({ ...d, sender: profileMap.get(d.sender_id) }));
    },
    enabled: !!user && showInquiries,
  });

  const filtered = (listings || []).filter(l => {
    const q = search.toLowerCase();
    const c = codeSearch.toLowerCase();
    const matchSearch = !q || l.title.toLowerCase().includes(q) || l.city?.toLowerCase().includes(q) || l.type.toLowerCase().includes(q);
    const matchCode = !c || l.access_code?.toLowerCase().includes(c);
    return matchSearch && matchCode;
  });

  const handleDelete = async (id: string) => {
    setDeleting(id);
    const { error } = await supabase.from('listings').delete().eq('id', id);
    setDeleting(null);
    if (error) { toast.error(error.message); return; }
    toast.success('Listing deleted');
    queryClient.invalidateQueries({ queryKey: ['admin-listings'] });
    if (selected?.id === id) setSelected(null);
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success('Code copied!');
  };

  const typeLabel = (t: string) => {
    const found = CATEGORIES.find(c => c.value === t);
    return found?.label || t;
  };

  const handleSave = async () => {
    if (!user) return;
    if (!form.title.trim()) return toast.error('Title required');
    setSaving(true);
    const tagsArr = form.tags.split(',').map(s => s.trim()).filter(Boolean);
    const { error } = await supabase.from('listings').insert({
      user_id: user.id,
      type: form.type,
      title: form.title.trim(),
      description: form.description || null,
      price: form.price ? parseFloat(form.price) : null,
      contact: form.contact || null,
      city: form.city || null,
      area: form.area || null,
      tags: tagsArr.length ? tagsArr : null,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success('Listing added');
    resetForm();
    setAddOpen(false);
    queryClient.invalidateQueries({ queryKey: ['admin-listings'] });
  };

  const filteredByCategory = filtered.filter(l => categoryFilter === 'all' || l.type === categoryFilter);

  // Category-specific helper labels
  const titlePlaceholder: Record<string, string> = {
    staff: 'e.g., Mr. Sharma (Math Teacher)',
    notes_books: 'e.g., Class 12 Physics Notes',
    service: 'e.g., Printing & Photocopy',
    equipment: 'e.g., Study Desk + Lamp',
    coaching: 'Coaching name',
    library: 'Library name',
    pg: 'PG name',
    hostel: 'Hostel name',
    room_rent: 'Room title',
    home_tuition: 'Tuition title',
  };

  return (
    <AdminLayout title="My Listings">
      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Toggle: Listings vs Inquiries */}
        <div className="flex items-center justify-between mb-4 gap-2">
          <h1 className="text-xl font-bold text-foreground flex-1">{showInquiries ? 'Inquiries' : 'My Listings'}</h1>
          {!showInquiries && (
            <Dialog open={addOpen} onOpenChange={(o) => { setAddOpen(o); if (!o) resetForm(); }}>
              <DialogTrigger asChild><Button size="sm" className="gap-1"><Plus className="w-4 h-4" /> Add Listing</Button></DialogTrigger>
              <DialogContent className="max-w-sm max-h-[90vh] overflow-y-auto">
                <DialogHeader><DialogTitle>Add Listing</DialogTitle></DialogHeader>
                <div className="space-y-3 mt-2">
                  <div>
                    <Label>Category *</Label>
                    <Select value={form.type} onValueChange={v => setForm({ ...form, type: v })}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Title *</Label>
                    <Input placeholder={titlePlaceholder[form.type]} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="mt-1" />
                  </div>
                  <div>
                    <Label>Description</Label>
                    <Textarea
                      placeholder={
                        form.type === 'staff' ? 'Subject, experience, timings...' :
                        form.type === 'notes_books' ? 'Author, condition, edition...' :
                        form.type === 'service' ? 'What you offer, hours...' :
                        form.type === 'equipment' ? 'Type, condition, rent/sell...' :
                        'Details about this listing'
                      }
                      value={form.description}
                      onChange={e => setForm({ ...form, description: e.target.value })}
                      className="mt-1 min-h-[70px]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label>Price (₹)</Label>
                      <Input type="number" placeholder="0" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} className="mt-1" />
                    </div>
                    <div>
                      <Label>Contact</Label>
                      <Input placeholder="Phone" value={form.contact} onChange={e => setForm({ ...form, contact: e.target.value })} className="mt-1" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div><Label>City</Label><Input value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} className="mt-1" /></div>
                    <div><Label>Area</Label><Input value={form.area} onChange={e => setForm({ ...form, area: e.target.value })} className="mt-1" /></div>
                  </div>
                  <div>
                    <Label>Tags (comma-separated)</Label>
                    <Input placeholder="e.g., Math, JEE, Hindi" value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })} className="mt-1" />
                  </div>
                  <Button className="w-full" onClick={handleSave} disabled={saving}>
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Listing'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Inquiries</span>
            <Switch checked={showInquiries} onCheckedChange={setShowInquiries} />
          </div>
        </div>

        {showInquiries ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">{inquiries?.length || 0} inquiry messages</p>
            {inquiries?.map((inq: any) => (
              <Card key={inq.id} className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <button onClick={() => { if (inq.sender?.username) navigate(`/u/${inq.sender.username}`); }} className="w-9 h-9 rounded-full bg-accent/10 flex items-center justify-center text-xs font-bold text-accent shrink-0 overflow-hidden">
                      {inq.sender?.avatar_url ? <img src={inq.sender.avatar_url} alt="" className="w-9 h-9 object-cover" /> : (inq.sender?.display_name || 'U')[0]}
                    </button>
                    <div className="flex-1 min-w-0">
                      <button onClick={() => { if (inq.sender?.username) navigate(`/u/${inq.sender.username}`); }} className="text-left">
                        <p className="text-sm font-medium text-foreground hover:text-accent">{inq.sender?.display_name || 'Student'}</p>
                        {inq.sender?.username && <p className="text-[10px] text-accent">@{inq.sender.username}</p>}
                      </button>
                      <p className="text-xs text-muted-foreground mt-0.5">{inq.text}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">{inq.created_at ? new Date(inq.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}</p>
                    </div>
                    <MessageCircle className="w-4 h-4 text-muted-foreground shrink-0" />
                  </div>
                </CardContent>
              </Card>
            ))}
            {(!inquiries || inquiries.length === 0) && (
              <div className="text-center py-16"><p className="text-muted-foreground">No inquiries yet</p></div>
            )}
          </div>
        ) : (
          <>
            {/* Quick-add preset chips */}
            <div className="flex gap-2 overflow-x-auto pb-2 mb-3 scrollbar-hide">
              {[
                { type: 'coaching', label: '📚 Coaching post' },
                { type: 'library', label: '📖 Library offer' },
                { type: 'staff', label: '👨‍🏫 Teacher / Staff' },
                { type: 'pg', label: '🏠 PG / Hostel / Room' },
              ].map(p => (
                <Button key={p.type} size="sm" variant="outline" className="shrink-0 h-8 text-xs"
                  onClick={() => { setForm({ ...form, type: p.type }); setAddOpen(true); }}>
                  <Plus className="w-3 h-3 mr-1" /> {p.label}
                </Button>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search listings..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
              </div>
              <div className="relative w-full sm:w-48">
                <Copy className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search by code..." value={codeSearch} onChange={e => setCodeSearch(e.target.value)} className="pl-10" />
              </div>
            </div>

            {/* Category filter chips — horizontal scroll on mobile, wrap on desktop */}
            <div className="flex gap-2 overflow-x-auto md:overflow-visible md:flex-wrap pb-2 mb-3 -mx-1 px-1 scrollbar-hide">
              <Button size="sm" variant={categoryFilter === 'all' ? 'default' : 'outline'} className="shrink-0 h-7 text-xs" onClick={() => setCategoryFilter('all')}>All</Button>
              {CATEGORIES.map(c => (
                <Button key={c.value} size="sm" variant={categoryFilter === c.value ? 'default' : 'outline'} className="shrink-0 h-7 text-xs" onClick={() => setCategoryFilter(c.value)}>{c.label}</Button>
              ))}
            </div>

            <p className="text-sm text-muted-foreground mb-4">{filteredByCategory.length} listing(s)</p>

            {isLoading ? (
              <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>
            ) : filteredByCategory.length === 0 ? (
              <div className="text-center py-16"><p className="text-muted-foreground">No listings found</p></div>
            ) : (
              <div className="space-y-3">
                {filteredByCategory.map(l => (
                  <Card key={l.id} className="border-0 shadow-sm">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <h3 className="font-semibold text-foreground truncate">{l.title}</h3>
                            <Badge variant="secondary" className="text-[10px]">{typeLabel(l.type)}</Badge>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                            {l.access_code && (
                              <span className="font-mono bg-muted px-1.5 py-0.5 rounded cursor-pointer hover:bg-accent/10" onClick={() => copyCode(l.access_code)}>
                                Code: {l.access_code}
                              </span>
                            )}
                            {l.price && <span>₹{l.price}</span>}
                            {l.city && <span>{l.city}</span>}
                          </div>
                          {l.description && <p className="text-xs text-muted-foreground line-clamp-1">{l.description}</p>}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSelected(l)}><Eye className="w-4 h-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(l.id)} disabled={deleting === l.id}>
                            {deleting === l.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}

        <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
          <DialogContent className="max-w-sm">
            {selected && (
              <>
                <DialogHeader><DialogTitle>{selected.title}</DialogTitle></DialogHeader>
                <div className="space-y-3 mt-2">
                  <Badge variant="secondary">{typeLabel(selected.type)}</Badge>
                  {selected.access_code && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono bg-muted px-2 py-1 rounded">Code: {selected.access_code}</span>
                      <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => copyCode(selected.access_code)}>
                        <Copy className="w-3 h-3 mr-1" /> Copy
                      </Button>
                    </div>
                  )}
                  {selected.description && <p className="text-sm text-muted-foreground">{selected.description}</p>}
                  {selected.price && <p className="text-sm font-semibold text-foreground">₹{selected.price}</p>}
                  {selected.contact && <p className="text-sm text-muted-foreground">Contact: {selected.contact}</p>}
                  {selected.city && <p className="text-sm text-muted-foreground">City: {selected.city}</p>}
                  {selected.area && <p className="text-sm text-muted-foreground">Area: {selected.area}</p>}
                  <Button variant="destructive" className="w-full" onClick={() => handleDelete(selected.id)}>
                    <Trash2 className="w-4 h-4 mr-2" /> Delete Listing
                  </Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Sticky FAB on mobile */}
        {!showInquiries && (
          <Button
            size="icon"
            className="md:hidden fixed bottom-20 right-4 h-14 w-14 rounded-full shadow-lg z-40"
            onClick={() => setAddOpen(true)}
            aria-label="Add listing"
          >
            <Plus className="w-6 h-6" />
          </Button>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminListings;
