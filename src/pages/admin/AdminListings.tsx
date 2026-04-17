import { useState } from 'react';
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

const CATEGORIES = [
  { value: 'staff', label: '👨‍🏫 Staff / Teacher' },
  { value: 'notes_books', label: '📝 Notes & Books' },
  { value: 'service', label: '🛎️ Service' },
  { value: 'equipment', label: '🪑 Equipment' },
  { value: 'coaching', label: '📚 Coaching' },
  { value: 'library', label: '📖 Library' },
  { value: 'pg', label: '🏠 PG' },
  { value: 'hostel', label: '🏨 Hostel' },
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
      const { data: profiles } = await supabase.from('profiles').select('user_id, display_name, avatar_url').in('user_id', senderIds);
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
    const map: Record<string, string> = { coaching: '📚 Coaching', library: '📖 Library', pg: '🏠 PG', hostel: '🏨 Hostel', room_rent: '🏡 Room', notes_books: '📝 Notes', home_tuition: '🎓 Tuition', find_partner: '🤝 Partner' };
    return map[t] || t;
  };

  return (
    <AdminLayout title="My Listings">
      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Toggle: Listings vs Inquiries */}
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-foreground">{showInquiries ? 'Inquiries' : 'My Listings'}</h1>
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
                    <div className="w-9 h-9 rounded-full bg-accent/10 flex items-center justify-center text-xs font-bold text-accent shrink-0">
                      {(inq.sender?.display_name || 'U')[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{inq.sender?.display_name || 'Student'}</p>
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

            <p className="text-sm text-muted-foreground mb-4">{filtered.length} listing(s)</p>

            {isLoading ? (
              <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-16"><p className="text-muted-foreground">No listings found</p></div>
            ) : (
              <div className="space-y-3">
                {filtered.map(l => (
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
      </div>
    </AdminLayout>
  );
};

export default AdminListings;
