import { useEffect } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import StudentBottomNav from '@/components/StudentBottomNav';
import FloatingChatButton from '@/components/FloatingChatButton';
import AskNaviBar from '@/components/student/AskNaviBar';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ArrowLeft, Plus, Trash2, Loader2, Share2, MessageCircle, Lock, Inbox, MoreVertical, CheckCircle2, Ban, BadgeCheck } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { LISTING_COLUMNS } from '@/lib/dbColumns';
import { computeSellerEarnings } from '@/lib/sellerEarnings';

const StudentListings = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [view, setView] = useState<'listings' | 'inquiries'>('listings');

  const { data: listings, isLoading } = useQuery({
    queryKey: ['my-listings', user?.id],
    queryFn: async () => {
      const { data } = await supabase.from('listings').select(LISTING_COLUMNS).eq('user_id', user!.id).order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!user,
  });

  // Inquiries = messages received about my listings (anyone DM-ing me)
  const { data: inquiries = [], isLoading: inqLoading } = useQuery({
    queryKey: ['my-inquiries', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('messages')
        .select('id, sender_id, text, created_at, read, library_id')
        .eq('receiver_id', user!.id)
        .order('created_at', { ascending: false })
        .limit(50);
      if (!data?.length) return [];
      const senderIds = Array.from(new Set(data.map((m: any) => m.sender_id)));
      const { data: profiles } = await supabase
        .from('profiles_public')
        .select('user_id, username, display_name, avatar_url')
        .in('user_id', senderIds);
      const pmap = new Map((profiles || []).map((p: any) => [p.user_id, p]));
      // group by sender — keep only latest per sender
      const seen = new Set<string>();
      const grouped: any[] = [];
      for (const m of data) {
        if (seen.has(m.sender_id)) continue;
        seen.add(m.sender_id);
        grouped.push({ ...m, sender: pmap.get(m.sender_id) });
      }
      return grouped;
    },
    enabled: !!user,
  });

  // Realtime: refresh listings & inquiries when anything changes
  useEffect(() => {
    if (!user) return;
    const ch = supabase
      .channel('student-listings-rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'listings', filter: `user_id=eq.${user.id}` }, () => {
        queryClient.invalidateQueries({ queryKey: ['my-listings', user.id] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `receiver_id=eq.${user.id}` }, () => {
        queryClient.invalidateQueries({ queryKey: ['my-inquiries', user.id] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, queryClient]);

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('listings').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['my-listings'] }); toast.success('Listing deleted'); },
  });

  const markSold = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('listings').update({ sold_at: new Date().toISOString() } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['my-listings'] }); toast.success('Marked as sold ✅'); },
  });

  const blockUser = async (blockedId: string) => {
    if (!user) return;
    const { error } = await supabase.from('blocked_users').insert({ user_id: user.id, blocked_user_id: blockedId } as any);
    if (error && !error.message.includes('duplicate')) toast.error('Could not block');
    else { toast.success('User blocked 🚫'); queryClient.invalidateQueries({ queryKey: ['my-inquiries', user.id] }); }
  };

  const acceptInquiry = (senderId: string) => {
    navigate(`/student/chat-hub?to=${senderId}`);
  };

  const typeLabels: Record<string, string> = { room_rent: '🏠 Room Rent', coaching: '📚 Coaching', service: '🔧 Service', notes_books: '📖 Notes & Books', home_tuition: '🎓 Home Tuition', find_partner: '🤝 Find Partner' };

  const isLoaded = view === 'listings' ? !isLoading : !inqLoading;

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6 max-w-lg mx-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-muted"><ArrowLeft className="w-5 h-5" /></button>
            <h1 className="text-xl font-bold text-foreground">My Listings</h1>
          </div>
          <Button size="sm" onClick={() => navigate('/student/create-listing')} className="rounded-xl gap-1">
            <Plus className="w-4 h-4" /> New
          </Button>
        </div>

        {(() => { const e = computeSellerEarnings(listings || []); return (
          <div className="mb-4 rounded-2xl border border-border bg-card p-4">
            <p className="text-xs font-semibold text-muted-foreground">Total earnings</p>
            <p className="mt-1 text-3xl font-bold text-foreground">₹{e.earned.toLocaleString('en-IN')}</p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-muted p-2"><p className="text-base font-bold">{e.sold}</p><p className="text-[11px] text-muted-foreground">Sold</p></div>
              <div className="rounded-xl bg-muted p-2"><p className="text-base font-bold">{e.active}</p><p className="text-[11px] text-muted-foreground">Active</p></div>
              <div className="rounded-xl bg-muted p-2"><p className="text-base font-bold">₹{e.potential.toLocaleString('en-IN')}</p><p className="text-[11px] text-muted-foreground">Listed value</p></div>
            </div>
          </div>
        ); })()}

        {/* Navi — marketplace AI shopping assistant */}
        <AskNaviBar placeholder="Ask Navi — books, notes, coaching kit dhundo…" />

        {/* Toggle: My Listings / Inquiries */}
        <div className="flex gap-2 mb-4">
          <button onClick={() => setView('listings')} className={`flex-1 py-2 rounded-xl text-xs font-medium transition-all ${view === 'listings' ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'}`}>
            My Listings
          </button>
          <button onClick={() => setView('inquiries')} className={`flex-1 py-2 rounded-xl text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${view === 'inquiries' ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'}`}>
            <Inbox className="w-3.5 h-3.5" /> Inquiries
            {inquiries.filter((i: any) => !i.read).length > 0 && (
              <span className="bg-destructive text-destructive-foreground text-[10px] px-1.5 rounded-full">{inquiries.filter((i: any) => !i.read).length}</span>
            )}
          </button>
        </div>

        {!isLoaded ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>
        ) : view === 'listings' ? (
          !listings?.length ? (
            <div className="text-center py-16">
              <p className="text-muted-foreground mb-4">No listings yet</p>
              <Button onClick={() => navigate('/student/create-listing')}>Create Your First Listing</Button>
            </div>
          ) : (
            <div className="space-y-3">
              {listings.map((item: any, i: number) => (
                <motion.div key={item.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                  <Card className={`border-0 shadow-xs cursor-pointer hover:shadow-md transition-shadow relative ${item.sold_at ? 'opacity-70' : ''}`} onClick={() => navigate(`/student/listings/${item.id}`)}>
                    {item.sold_at && (
                      <div className="absolute top-3 right-3 z-10 bg-green-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1">
                        <BadgeCheck className="w-3 h-3" /> SOLD
                      </div>
                    )}
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1 min-w-0 pr-2">
                          <Badge variant="secondary" className="text-[10px] mb-1">{typeLabels[item.type] || item.type}</Badge>
                          <h3 className="font-semibold text-foreground truncate">{item.title}</h3>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <button className="p-1.5 rounded-lg hover:bg-muted">
                              <MoreVertical className="w-4 h-4 text-muted-foreground" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                            {!item.sold_at && (
                              <DropdownMenuItem onClick={() => markSold.mutate(item.id)}>
                                <CheckCircle2 className="w-4 h-4 mr-2 text-green-600" /> Mark as Sold
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={() => navigate(`/student/listings/${item.id}`)}>
                              <MessageCircle className="w-4 h-4 mr-2" /> View
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => deleteMutation.mutate(item.id)} className="text-destructive">
                              <Trash2 className="w-4 h-4 mr-2" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      {item.description && <p className="text-sm text-muted-foreground mb-2 line-clamp-2">{item.description}</p>}
                      <div className="flex items-center gap-2 text-[11px] text-muted-foreground mb-2 flex-wrap">
                        {item.hide_address && <span className="inline-flex items-center gap-1 bg-accent/10 text-accent px-1.5 py-0.5 rounded"><Lock className="w-3 h-3" /> Address hidden</span>}
                        {item.hide_contact && <span className="inline-flex items-center gap-1 bg-accent/10 text-accent px-1.5 py-0.5 rounded"><Lock className="w-3 h-3" /> Phone hidden</span>}
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                          {(item.price !== null && item.price !== undefined) && <span>{Number(item.price) === 0 ? 'Free 🎁' : `₹${item.price}`}</span>}
                          {[item.area, item.city, item.pin_code].filter(Boolean).length > 0 && (
                            <span className="truncate">{[item.area, item.city, item.pin_code].filter(Boolean).join(' · ')}</span>
                          )}
                        </div>
                        <button onClick={(e) => {
                          e.stopPropagation();
                          const text = encodeURIComponent(`Check out "${item.title}" on Navadhyay!\n${item.description ? item.description + '\n' : ''}${item.price ? '💰 ₹' + item.price + '\n' : ''}${item.city ? '📍 ' + item.city : ''}`);
                          window.open(`https://wa.me/?text=${text}`, '_blank');
                        }} className="flex items-center gap-1 text-xs bg-green-500/10 text-green-600 px-2 py-1 rounded-lg shrink-0">
                          <Share2 className="w-3 h-3" /> Share
                        </button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )
        ) : (
          // ── Inquiries tab ────────────────────────────────────────────────────
          inquiries.length === 0 ? (
            <div className="text-center py-16">
              <Inbox className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
              <p className="text-muted-foreground">No inquiries yet</p>
              <p className="text-xs text-muted-foreground mt-1">Messages from interested buyers will appear here</p>
            </div>
          ) : (
            <div className="space-y-2">
              {inquiries.map((m: any, i: number) => (
                <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                  <Card className="border-0 shadow-xs cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate(`/student/chat-hub?to=${m.sender_id}`)}>
                    <CardContent className="p-3 flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-accent/15 flex items-center justify-center text-sm font-semibold text-accent overflow-hidden shrink-0">
                        {m.sender?.avatar_url ? (
                          <img src={m.sender.avatar_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          (m.sender?.display_name || m.sender?.username || 'U').charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-sm text-foreground truncate">
                            {m.sender?.display_name || (m.sender?.username ? `@${m.sender.username}` : 'User')}
                          </p>
                          <span className="text-[10px] text-muted-foreground shrink-0">
                            {new Date(m.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{m.text}</p>
                      </div>
                      {!m.read && <span className="w-2 h-2 rounded-full bg-accent shrink-0" />}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                          <button className="p-1.5 rounded-lg hover:bg-muted shrink-0">
                            <MoreVertical className="w-4 h-4 text-muted-foreground" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                          <DropdownMenuItem onClick={() => acceptInquiry(m.sender_id)}>
                            <CheckCircle2 className="w-4 h-4 mr-2 text-green-600" /> Accept & Chat
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => blockUser(m.sender_id)} className="text-destructive">
                            <Ban className="w-4 h-4 mr-2" /> Block User
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )
        )}
      </div>
      <FloatingChatButton />
      <StudentBottomNav />
    </div>
  );
};

export default StudentListings;
