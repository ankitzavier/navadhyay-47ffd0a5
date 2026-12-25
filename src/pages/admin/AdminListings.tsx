import { useState, useEffect } from 'react';
import { fetchListingContact } from '@/lib/dbColumns';

import { useNavigate } from '@/lib/router-compat';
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Search, Trash2, Eye, Copy, Loader2, MessageCircle, Plus, Share2, BadgeCheck, CheckCircle2, MoreVertical } from 'lucide-react';
import { toast } from 'sonner';
import { ListingTypePicker, ListingPickerType } from '@/components/ListingTypePicker';
import { ListingFormDialog } from '@/components/ListingFormDialog';
import { FeedSkeletonList } from '@/components/ContentSkeleton';
import { motion } from 'framer-motion';
import { LISTING_COLUMNS } from '@/lib/dbColumns';

const CATEGORIES = [
  { value: 'notes_books', label: '📝 Books / Notes' },
  { value: 'staff', label: '👨‍🏫 Teacher / Staff' },
  { value: 'room_rent', label: '🤝 Find Room Partner' },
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

  // contact/address come from the server-checked lookup, never the raw table
  useEffect(() => {
    if (!selected?.id || (selected as any).contact !== undefined) return;
    let cancelled = false;
    (async () => {
      const priv = await fetchListingContact(selected.id);
      if (!cancelled) setSelected((prev) => (prev && prev.id === selected.id ? ({ ...prev, ...priv } as any) : prev));
    })();
    return () => { cancelled = true; };
  }, [selected?.id]);

  const [deleting, setDeleting] = useState<string | null>(null);
  const [showInquiries, setShowInquiries] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [formType, setFormType] = useState<ListingPickerType | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const { data: listings, isLoading } = useQuery({
    queryKey: ['admin-listings', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase.from('listings').select(LISTING_COLUMNS).eq('user_id', user.id).order('created_at', { ascending: false });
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
      const { data: profiles } = await supabase.from('profiles_public').select('user_id, display_name, avatar_url, username').in('user_id', senderIds);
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

  const markSold = async (id: string) => {
    const { error } = await supabase.from('listings').update({ sold_at: new Date().toISOString() } as any).eq('id', id);
    if (error) return toast.error(error.message);
    toast.success('Marked as sold ✅');
    queryClient.invalidateQueries({ queryKey: ['admin-listings'] });
    return undefined;
  };

  const shareListing = (item: any) => {
    const text = encodeURIComponent(`Check out "${item.title}" on Navadhyay!\n${item.description ? item.description + '\n' : ''}${item.price ? '💰 ₹' + item.price + '\n' : ''}${item.city ? '📍 ' + item.city : ''}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success('Code copied!');
  };

  const typeLabel = (t: string) => {
    const found = CATEGORIES.find(c => c.value === t);
    return found?.label || t;
  };

  const filteredByCategory = filtered.filter(l => categoryFilter === 'all' || l.type === categoryFilter);

  const openPickerOrForm = (preset?: ListingPickerType) => {
    if (preset) { setFormType(preset); setFormOpen(true); }
    else setPickerOpen(true);
  };


  return (
    <AdminLayout title="My Listings">
      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Toggle: Listings vs Inquiries */}
        <div className="flex items-center justify-between mb-4 gap-2">
          <h1 className="text-xl font-bold text-foreground flex-1">{showInquiries ? 'Inquiries' : 'My Listings'}</h1>
          {!showInquiries && (
            <Button size="sm" className="gap-1" onClick={() => openPickerOrForm()}>
              <Plus className="w-4 h-4" /> Add Listing
            </Button>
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
              <Card key={inq.id} className="border-0 shadow-xs">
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
              {([
                { type: 'notes_books' as ListingPickerType, label: '📝 Books / Notes' },
                { type: 'staff' as ListingPickerType, label: '👨‍🏫 Teacher / Staff' },
                { type: 'room_rent' as ListingPickerType, label: '🤝 Room Partner' },
              ]).map(p => (
                <Button key={p.type} size="sm" variant="outline" className="shrink-0 h-8 text-xs"
                  onClick={() => openPickerOrForm(p.type)}>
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
              <FeedSkeletonList count={3} />
            ) : filteredByCategory.length === 0 ? (
              <div className="text-center py-16"><p className="text-muted-foreground">No listings found</p></div>
            ) : (
              <div className="space-y-3">
                {filteredByCategory.map((l: any, i) => (
                  <motion.div key={l.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                    <Card className={`border-0 shadow-xs cursor-pointer hover:shadow-md transition-shadow relative ${l.sold_at ? 'opacity-70' : ''}`} onClick={() => setSelected(l)}>
                      {l.sold_at && (
                        <div className="absolute top-3 right-3 z-10 bg-green-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1">
                          <BadgeCheck className="w-3 h-3" /> SOLD
                        </div>
                      )}
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1 min-w-0 pr-2">
                            <Badge variant="secondary" className="text-[10px] mb-1">{typeLabel(l.type)}</Badge>
                            <h3 className="font-semibold text-foreground truncate">{l.title}</h3>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                              <button className="p-1.5 rounded-lg hover:bg-muted">
                                <MoreVertical className="w-4 h-4 text-muted-foreground" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                              {!l.sold_at && (
                                <DropdownMenuItem onClick={() => markSold(l.id)}>
                                  <CheckCircle2 className="w-4 h-4 mr-2 text-green-600" /> Mark as Sold
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem onClick={() => setSelected(l)}>
                                <Eye className="w-4 h-4 mr-2" /> View
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleDelete(l.id)} className="text-destructive">
                                <Trash2 className="w-4 h-4 mr-2" /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                        {l.description && <p className="text-sm text-muted-foreground mb-2 line-clamp-2">{l.description}</p>}
                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground mb-2 flex-wrap">
                          {l.access_code && (
                            <span className="font-mono bg-muted px-1.5 py-0.5 rounded cursor-pointer hover:bg-accent/10" onClick={(e) => { e.stopPropagation(); copyCode(l.access_code); }}>
                              Code: {l.access_code}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 text-sm text-muted-foreground">
                            {(l.price !== null && l.price !== undefined) && <span>{Number(l.price) === 0 ? 'Free 🎁' : `₹${l.price}`}</span>}
                            {[l.area, l.city].filter(Boolean).length > 0 && (
                              <span className="truncate">{[l.area, l.city].filter(Boolean).join(' · ')}</span>
                            )}
                          </div>
                          <button onClick={(e) => { e.stopPropagation(); shareListing(l); }} className="flex items-center gap-1 text-xs bg-green-500/10 text-green-600 px-2 py-1 rounded-lg shrink-0">
                            <Share2 className="w-3 h-3" /> Share
                          </button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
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
            onClick={() => openPickerOrForm()}
            aria-label="Add listing"
          >
            <Plus className="w-6 h-6" />
          </Button>
        )}

        <ListingTypePicker open={pickerOpen} onOpenChange={setPickerOpen}
          onPick={(t) => { setFormType(t); setFormOpen(true); }} />
        <ListingFormDialog open={formOpen} onOpenChange={setFormOpen} type={formType}
          onCreated={() => queryClient.invalidateQueries({ queryKey: ['admin-listings'] })} />
      </div>
    </AdminLayout>
  );
};

export default AdminListings;
