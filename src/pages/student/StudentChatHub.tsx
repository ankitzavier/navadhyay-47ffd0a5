import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from '@/lib/router-compat';
import { ArrowLeft, MessageCircle, Users, Inbox, Send, Loader2, User, ShoppingBag, Megaphone, Image as ImageIcon, X, Ban, MoreVertical, Check, CheckCheck, Search } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { usePartnerPresence } from '@/hooks/usePresence';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { format, formatDistanceToNow } from 'date-fns';

type Tab = 'library' | 'marketplace' | 'hub' | 'community' | 'requests';

const tabs: { key: Tab; icon: typeof MessageCircle; label: string }[] = [
  { key: 'marketplace', icon: Inbox, label: 'All Chats' },
  { key: 'library', icon: MessageCircle, label: 'Library' },
  { key: 'hub', icon: Megaphone, label: 'Hub' },
  { key: 'community', icon: Users, label: 'Community' },
  { key: 'requests', icon: ShoppingBag, label: 'Requests' },
];

const StudentChatHub = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryFromTo = searchParams.get('to');
  const queryPrefill = searchParams.get('prefill');
  const [activeTab, setActiveTab] = useState<Tab>(() => {
    const tab = searchParams.get('tab');
    return tabs.find(item => item.key === tab)?.key || 'marketplace';
  });
  const [forcedPartner, setForcedPartner] = useState<string | null>(queryFromTo);
  // Tracks whether any DM is currently open (either via URL or via tap-from-list)
  const [dmOpen, setDmOpen] = useState<boolean>(!!queryFromTo);

  // Sync if URL changes (e.g., user re-navigates from another listing)
  useEffect(() => {
    if (queryFromTo) {
      setForcedPartner(queryFromTo);
      setActiveTab('marketplace');
      setDmOpen(true);
    }
  }, [queryFromTo]);

  // When a DM is open we hide the tab strip entirely (WhatsApp-style, no double headers)
  const isFocusedDM = dmOpen;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {!isFocusedDM && (
        <div className="sticky top-0 z-30 bg-card/95 backdrop-blur-lg border-b border-border">
          {/* Compact WhatsApp-style header: back + title + (placeholder action) */}
          <div className="max-w-2xl mx-auto px-2 h-12 flex items-center gap-1">
            <button
              onClick={() => navigate(-1)}
              className="p-2 rounded-full hover:bg-muted shrink-0"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </button>
            <h1 className="text-base font-bold text-foreground flex-1">Chats</h1>
          </div>
          {/* Pill chip tabs — same horizontal scroll pattern as Notes */}
          <div className="max-w-2xl mx-auto">
            <div className="overflow-x-auto scrollbar-hide px-3 pb-2">
              <div className="flex gap-2 w-max">
                {tabs.map(({ key, icon: Icon, label }) => {
                  const active = activeTab === key;
                  return (
                    <button
                      key={key}
                      onClick={() => setActiveTab(key)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                        active
                          ? 'bg-accent text-accent-foreground shadow-xs ring-2 ring-accent/20'
                          : 'bg-muted text-muted-foreground hover:bg-muted/80'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}


      <div className="max-w-2xl mx-auto w-full flex-1 flex flex-col">
        {activeTab === 'library' && <LibraryChatTab onDmChange={setDmOpen} />}
        {activeTab === 'marketplace' && <MarketplaceChatTab forcedPartner={forcedPartner} prefill={queryPrefill} onClearForced={() => { setForcedPartner(null); setDmOpen(false); }} onDmChange={setDmOpen} />}
        {activeTab === 'hub' && <MyHubTab />}
        {activeTab === 'community' && <CommunityTab />}
        {activeTab === 'requests' && <RequestsTab />}
      </div>
    </div>
  );
};

/* ====== LIBRARY CHAT TAB (admin-student only) ====== */
const LibraryChatTab = ({ onDmChange }: { onDmChange?: (open: boolean) => void }) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedPartner, setSelectedPartner] = useState<string | null>(null);

  // Get conversations where library_id is NOT empty (library chats)
  const { data: conversations = [], isLoading } = useQuery({
    queryKey: ['library-conversations', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .or(`sender_id.eq.${user!.id},receiver_id.eq.${user!.id}`)
        .not('library_id', 'is', null)
        .order('created_at', { ascending: false })
        .limit(50);
      if (!data) return [];
      const convMap = new Map<string, { partnerId: string; lastMsg: string; lastTime: string; unread: number; libraryId: string }>();
      for (const msg of data) {
        const partnerId = msg.sender_id === user!.id ? msg.receiver_id : msg.sender_id;
        if (!convMap.has(partnerId)) {
          convMap.set(partnerId, { partnerId, lastMsg: msg.text, lastTime: msg.created_at || '', unread: msg.receiver_id === user!.id && !msg.read ? 1 : 0, libraryId: msg.library_id });
        } else if (msg.receiver_id === user!.id && !msg.read) {
          convMap.get(partnerId)!.unread++;
        }
      }
      return Array.from(convMap.values());
    },
    enabled: !!user,
  });

  const partnerIds = conversations.map(c => c.partnerId);
  const { data: profiles = [] } = useQuery({
    queryKey: ['conv-profiles', partnerIds.join(',')],
    queryFn: async () => {
      if (!partnerIds.length) return [];
      const { data } = await supabase.from('profiles_public').select('user_id, display_name, avatar_url, username').in('user_id', partnerIds);
      return data || [];
    },
    enabled: partnerIds.length > 0,
  });

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`lib-conv-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
        const message = ((payload as any).new || (payload as any).old) as any;
        if (message && (message.sender_id === user.id || message.receiver_id === user.id)) {
          queryClient.invalidateQueries({ queryKey: ['library-conversations', user.id] });
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, queryClient]);

  useEffect(() => { onDmChange?.(!!selectedPartner); }, [selectedPartner, onDmChange]);

  if (selectedPartner) {
    const conv = conversations.find(c => c.partnerId === selectedPartner);
    return <DMChat partnerId={selectedPartner} libraryId={conv?.libraryId || ''} onBack={() => setSelectedPartner(null)} />;
  }

  if (isLoading) return <div className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" /></div>;

  if (conversations.length === 0) {
    return (
      <div className="text-center py-16 px-4">
        <MessageCircle className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
        <p className="font-medium text-foreground">No library chats yet</p>
        <p className="text-sm text-muted-foreground mt-1">Visit a library page and tap "Message" to start chatting with admins</p>
      </div>
    );
  }

  return <ConversationList conversations={conversations} profiles={profiles} onSelect={setSelectedPartner} userId={user!.id} />;
};

/* ====== MARKETPLACE CHAT TAB ====== */
const MarketplaceChatTab = ({ forcedPartner, prefill, onClearForced, onDmChange }: { forcedPartner: string | null; prefill: string | null; onClearForced: () => void; onDmChange?: (open: boolean) => void }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedPartner, setSelectedPartner] = useState<string | null>(forcedPartner);

  // If a forced partner comes via ?to= URL param, jump straight in
  useEffect(() => {
    if (forcedPartner) setSelectedPartner(forcedPartner);
  }, [forcedPartner]);

  // Marketplace chats — for now reuse messages table, we filter by context
  const { data: conversations = [], isLoading } = useQuery({
    queryKey: ['marketplace-conversations', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .or(`sender_id.eq.${user!.id},receiver_id.eq.${user!.id}`)
        .order('created_at', { ascending: false })
        .limit(50);
      if (!data) return [];
      const convMap = new Map<string, { partnerId: string; lastMsg: string; lastTime: string; unread: number; libraryId: string }>();
      for (const msg of data) {
        const partnerId = msg.sender_id === user!.id ? msg.receiver_id : msg.sender_id;
        if (!convMap.has(partnerId)) {
          convMap.set(partnerId, { partnerId, lastMsg: msg.text, lastTime: msg.created_at || '', unread: msg.receiver_id === user!.id && !msg.read ? 1 : 0, libraryId: msg.library_id });
        } else if (msg.receiver_id === user!.id && !msg.read) {
          convMap.get(partnerId)!.unread++;
        }
      }
      return Array.from(convMap.values());
    },
    enabled: !!user,
  });

  const partnerIds = conversations.map(c => c.partnerId);
  const { data: profiles = [] } = useQuery({
    queryKey: ['mkt-profiles', partnerIds.join(',')],
    queryFn: async () => {
      if (!partnerIds.length) return [];
      const { data } = await supabase.from('profiles_public').select('user_id, display_name, avatar_url, username').in('user_id', partnerIds);
      return data || [];
    },
    enabled: partnerIds.length > 0,
  });

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`mkt-conv-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
        const message = ((payload as any).new || (payload as any).old) as any;
        if (message && (message.sender_id === user.id || message.receiver_id === user.id)) {
          queryClient.invalidateQueries({ queryKey: ['marketplace-conversations', user.id] });
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, queryClient]);

  useEffect(() => { onDmChange?.(!!selectedPartner); }, [selectedPartner, onDmChange]);

  if (selectedPartner) {
    const conv = conversations.find(c => c.partnerId === selectedPartner);
    return <DMChat partnerId={selectedPartner} libraryId={conv?.libraryId || ''} prefill={selectedPartner === forcedPartner ? prefill : null} onBack={() => { setSelectedPartner(null); onClearForced(); }} />;
  }

  if (isLoading) return <div className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" /></div>;

  if (conversations.length === 0) {
    return (
      <div className="text-center py-16 px-4">
        <Inbox className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
        <p className="font-medium text-foreground">No chats yet</p>
        <p className="text-sm text-muted-foreground mt-1 mb-4">Find students, sellers and libraries in Marketplace to start a conversation.</p>
        <Button size="sm" onClick={() => navigate('/student/explore')}>Open Marketplace</Button>
      </div>
    );
  }

  return <ConversationList conversations={conversations} profiles={profiles} onSelect={setSelectedPartner} userId={user!.id} />;
};

/* ====== SHARED CONVERSATION LIST ====== */
const ConversationList = ({ conversations, profiles, onSelect, userId }: {
  conversations: { partnerId: string; lastMsg: string; lastTime: string; unread: number }[];
  profiles: { user_id: string; display_name: string | null; avatar_url: string | null; username?: string | null }[];
  onSelect: (id: string) => void;
  userId: string;
}) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const getProfile = (uid: string) => profiles.find(p => p.user_id === uid);
  const q = query.trim().toLowerCase();
  const filtered = q
    ? conversations.filter(c => {
        const p = getProfile(c.partnerId);
        const name = (p?.display_name || p?.username || '').toLowerCase();
        return name.includes(q) || c.lastMsg.toLowerCase().includes(q);
      })
    : conversations;

  return (
    <div>
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm px-3 py-2 border-b border-border/40">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats…"
            className="pl-9 h-9 text-sm"
          />
          {query && (
            <button onClick={() => setQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-muted">
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
      <div className="divide-y divide-border/40">
        {filtered.length === 0 && q && (
          <p className="text-center text-xs text-muted-foreground py-8">No chats match "{query}"</p>
        )}
        {filtered.map((conv, i) => {
          const p = getProfile(conv.partnerId);
          return (
            <motion.div key={conv.partnerId} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
              className="flex items-center gap-3 px-3 py-3 hover:bg-muted/40 transition-colors">
              <button onClick={(e) => { e.stopPropagation(); if (p?.username) navigate(`/u/${p.username}`); }} className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center shrink-0 overflow-hidden">
                {p?.avatar_url ? <img src={p.avatar_url} className="w-12 h-12 rounded-full object-cover" alt="" /> : <User className="w-6 h-6 text-accent" />}
              </button>
              <button onClick={() => onSelect(conv.partnerId)} className="flex-1 min-w-0 text-left cursor-pointer">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground truncate">{p?.display_name || 'User'}</p>
                  <span className="text-[10px] text-muted-foreground shrink-0">{conv.lastTime ? format(new Date(conv.lastTime), 'HH:mm') : ''}</span>
                </div>
                <div className="flex items-center justify-between gap-2 mt-0.5">
                  <p className="text-xs text-muted-foreground truncate">{conv.lastMsg}</p>
                  {conv.unread > 0 && (
                    <Badge className="bg-accent text-accent-foreground text-[10px] h-5 min-w-[20px] flex items-center justify-center rounded-full shrink-0">{conv.unread}</Badge>
                  )}
                </div>
              </button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};


/* ====== DM CHAT VIEW ====== */
const IMG_PREFIX = '[img]';

const DMChat = ({ partnerId, libraryId, prefill, onBack }: { partnerId: string; libraryId: string; prefill?: string | null; onBack: () => void }) => {
  const { online: partnerOnline, lastSeen: partnerLastSeen } = usePartnerPresence(partnerId);
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [msg, setMsg] = useState(prefill || '');
  const [sending, setSending] = useState(false);
  const [showNewMsg, setShowNewMsg] = useState(false);
  const [attaching, setAttaching] = useState(false);
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const navigate = useNavigate();
  const { data: partnerProfile } = useQuery({
    queryKey: ['dm-partner', partnerId],
    queryFn: async () => {
      const { data } = await supabase.from('profiles_public').select('display_name, avatar_url, username').eq('user_id', partnerId).maybeSingle();
      return data;
    },
  });

  const { data: messages = [], isLoading, error: messageError } = useQuery({
    queryKey: ['dm-messages', user?.id, partnerId],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${partnerId}),and(sender_id.eq.${partnerId},receiver_id.eq.${user.id})`)
        .order('created_at', { ascending: true })
        .limit(100);
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
    refetchInterval: 5000,
  });
  useEffect(() => {
    if (messageError) toast.error('Could not load messages. Please check your connection.');
  }, [messageError]);

  // Mark as read
  useEffect(() => {
    if (user && messages.length > 0) {
      supabase.from('messages').update({ read: true }).eq('receiver_id', user.id).eq('sender_id', partnerId).eq('read', false).then(() => {
        queryClient.invalidateQueries({ queryKey: ['library-conversations', user.id] });
        queryClient.invalidateQueries({ queryKey: ['marketplace-conversations', user.id] });
        queryClient.invalidateQueries({ queryKey: ['unread-count', user.id] });
      });
    }
  }, [messages, user, partnerId, queryClient]);

  // Realtime
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`dm-${user.id}-${partnerId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
        const message = ((payload as any).new || (payload as any).old) as any;
        if (!message) return;
        if ((message.sender_id === partnerId && message.receiver_id === user.id) || (message.sender_id === user.id && message.receiver_id === partnerId)) {
          queryClient.invalidateQueries({ queryKey: ['dm-messages', user.id, partnerId] });
          const el = scrollAreaRef.current;
          if (el && message.sender_id === partnerId) {
            const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 100;
            if (!isNearBottom) setShowNewMsg(true);
          }
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [partnerId, user, queryClient]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const scrollToBottom = () => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
    setShowNewMsg(false);
  };

  const handlePickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setAttaching(true);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `chat/${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error } = await supabase.storage.from('library-images').upload(path, file);
      if (error) throw error;
      const { data } = supabase.storage.from('library-images').getPublicUrl(path);
      setPendingImage(data.publicUrl);
    } catch {
      toast.error('Could not attach image');
    }
    setAttaching(false);
    e.target.value = '';
  };

  const sendMessage = async () => {
    if ((!msg.trim() && !pendingImage) || !user || sending) return;
    setSending(true);
    const text = pendingImage
      ? `${IMG_PREFIX}${pendingImage}${msg.trim() ? '\n' + msg.trim() : ''}`
      : msg.trim();
    const key = ['dm-messages', user.id, partnerId];
    // Optimistic insert — instant bubble while the server confirms
    const optimistic = {
      id: `tmp-${Date.now()}`,
      sender_id: user.id,
      receiver_id: partnerId,
      text,
      library_id: libraryId || null,
      created_at: new Date().toISOString(),
      read: false,
      _optimistic: true,
    };
    queryClient.setQueryData(key, (prev: any[] = []) => [...prev, optimistic]);
    const sentText = msg;
    const sentImg = pendingImage;
    setMsg('');
    setPendingImage(null);
    const { error } = await supabase.from('messages').insert({
      sender_id: user.id,
      receiver_id: partnerId,
      text,
      library_id: libraryId || null,
    });
    if (error) {
      // Rollback + restore composer
      queryClient.setQueryData(key, (prev: any[] = []) => prev.filter(m => m.id !== optimistic.id));
      setMsg(sentText);
      setPendingImage(sentImg);
      toast.error(error.message.includes('blocked') || error.code === '42501' ? 'You can no longer message this user' : 'Failed to send');
    } else {
      queryClient.invalidateQueries({ queryKey: key });
    }
    setSending(false);
  };


  const renderBubbleContent = (text: string) => {
    if (text.startsWith(IMG_PREFIX)) {
      const rest = text.slice(IMG_PREFIX.length);
      const newlineIdx = rest.indexOf('\n');
      const url = newlineIdx === -1 ? rest : rest.slice(0, newlineIdx);
      const caption = newlineIdx === -1 ? '' : rest.slice(newlineIdx + 1);
      return (
        <>
          <img src={url} alt="" className="rounded-lg max-w-full max-h-64 object-cover mb-1" loading="lazy" />
          {caption && <p>{caption}</p>}
        </>
      );
    }
    return <p>{text}</p>;
  };

  const [blockConfirm, setBlockConfirm] = useState(false);
  const handleBlock = async () => {
    if (!user || !partnerId) return;
    const { error } = await supabase.from('blocked_users').insert({ user_id: user.id, blocked_user_id: partnerId } as any);
    if (error && !error.message.includes('duplicate')) {
      toast.error('Could not block');
      return;
    }
    toast.success('User blocked. They can no longer message you.');
    setBlockConfirm(false);
    onBack();
  };


  return (
    <div className="flex flex-col h-[calc(100vh-64px)] bg-background">
      {/* WhatsApp-style header */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-border bg-card sticky top-0 z-10">
        <button onClick={onBack} className="p-1.5 rounded-full hover:bg-muted shrink-0" aria-label="Back">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <button
          onClick={() => { if ((partnerProfile as any)?.username) navigate(`/u/${(partnerProfile as any).username}`); }}
          className="relative w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center overflow-hidden shrink-0"
        >
          {partnerProfile?.avatar_url ? (
            <img src={partnerProfile.avatar_url} className="w-10 h-10 rounded-full object-cover" alt="" />
          ) : (
            <User className="w-5 h-5 text-accent" />
          )}
          {partnerOnline && (
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-card rounded-full" />
          )}
        </button>
        <button
          onClick={() => { if ((partnerProfile as any)?.username) navigate(`/u/${(partnerProfile as any).username}`); }}
          className="text-left flex-1 min-w-0"
        >
          <p className="text-sm font-semibold text-foreground truncate">{partnerProfile?.display_name || 'User'}</p>
          <p className={`text-[10px] font-medium ${partnerOnline ? 'text-green-600' : 'text-muted-foreground'}`}>
            {partnerOnline
              ? 'online'
              : partnerLastSeen
                ? `last seen ${formatDistanceToNow(new Date(partnerLastSeen), { addSuffix: true })}`
                : 'offline'}
          </p>
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="p-2 rounded-full hover:bg-muted shrink-0" aria-label="More">
              <MoreVertical className="w-5 h-5 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem onClick={() => setBlockConfirm(true)} className="text-destructive focus:text-destructive gap-2">
              <Ban className="w-4 h-4" /> Block user
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <AlertDialog open={blockConfirm} onOpenChange={setBlockConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Block {partnerProfile?.display_name || 'this user'}?</AlertDialogTitle>
            <AlertDialogDescription>
              They won't be able to message you anymore. You can unblock anytime from settings.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBlock} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Block</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>


      {/* Messages */}
      <div ref={scrollAreaRef} className="flex-1 overflow-y-auto px-3 py-3 relative bg-muted/20">
        {isLoading ? (
          <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" /></div>
        ) : messages.length === 0 ? (
          <div className="text-center py-16 px-4">
            <MessageCircle className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm font-medium text-foreground">Say hi to {partnerProfile?.display_name || 'them'} 👋</p>
            <p className="text-xs text-muted-foreground mt-1">Messages are private and end-to-end on Navadhyay.</p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {messages.map((m, idx) => {
              const isMe = m.sender_id === user?.id;
              const prev = messages[idx - 1];
              const showAvatar = !isMe && (!prev || prev.sender_id !== m.sender_id);
              return (
                <div key={m.id} className={`flex items-end gap-1.5 ${isMe ? 'justify-end' : 'justify-start'}`}>
                  {!isMe && (
                    <div className={`w-6 h-6 rounded-full bg-accent/10 flex items-center justify-center shrink-0 overflow-hidden ${showAvatar ? '' : 'invisible'}`}>
                      {partnerProfile?.avatar_url ? <img src={partnerProfile.avatar_url} className="w-6 h-6 rounded-full object-cover" alt="" /> : <User className="w-3 h-3 text-accent" />}
                    </div>
                  )}
                  <div className={`max-w-[78%] px-3.5 py-2 text-[14px] leading-snug shadow-xs ${
                    isMe
                      ? 'bg-primary text-primary-foreground rounded-[20px] rounded-br-md'
                      : 'bg-muted text-foreground rounded-[20px] rounded-bl-md'
                  }`}>
                    {renderBubbleContent(m.text)}
                    <div className={`flex items-center gap-1 mt-0.5 ${isMe ? 'justify-end text-primary-foreground/70' : 'text-muted-foreground'}`}>
                      <span className="text-[9px]">{m.created_at ? format(new Date(m.created_at), 'HH:mm') : ''}</span>
                      {isMe && (m.read ? <CheckCheck className="w-3 h-3 text-primary-foreground" /> : <Check className="w-3 h-3" />)}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>
        )}

        {showNewMsg && (
          <button onClick={scrollToBottom}
            className="sticky bottom-2 left-1/2 -translate-x-1/2 bg-accent text-accent-foreground text-xs px-4 py-2 rounded-full shadow-lg animate-bounce">
            ↓ New message
          </button>
        )}
      </div>

      {/* Input bar */}
      <div className="border-t border-border px-2 py-2 bg-card">
        {pendingImage && (
          <div className="relative inline-block mb-2 ml-2">
            <img src={pendingImage} alt="" className="h-16 w-16 rounded-lg object-cover" />
            <button onClick={() => setPendingImage(null)} className="absolute -top-1.5 -right-1.5 bg-background border border-border rounded-full p-0.5 shadow-sm">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => fileRef.current?.click()}
            disabled={attaching}
            className="p-2.5 rounded-full hover:bg-muted text-muted-foreground shrink-0"
            aria-label="Attach image"
          >
            {attaching ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImageIcon className="w-5 h-5" />}
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePickImage} />
          <Input
            value={msg}
            onChange={e => setMsg(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 rounded-full bg-muted border-0 h-11 px-5 text-sm"
            onKeyDown={e => e.key === 'Enter' && sendMessage()}
          />
          <Button
            size="icon"
            onClick={sendMessage}
            disabled={sending || (!msg.trim() && !pendingImage)}
            className="rounded-full shrink-0 h-10 w-10 bg-accent hover:bg-accent/90"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </Button>
        </div>
      </div>
    </div>
  );
};

/* ====== COMMUNITY TAB — Coming Soon ====== */
const CommunityTab = () => {
  return (
    <div className="flex flex-col flex-1 items-center justify-center px-6 py-20 text-center min-h-[60vh]">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 18 }}
        className="w-20 h-20 rounded-3xl bg-accent/10 flex items-center justify-center mb-5"
      >
        <Users className="w-10 h-10 text-accent" />
      </motion.div>
      <p className="text-2xl mb-1">🚧</p>
      <h2 className="text-lg font-bold text-foreground">Community — Coming Soon</h2>
      <p className="text-sm text-muted-foreground mt-2 max-w-xs">
        We're building a space where students across India can share notes, doubts and motivation. Stay tuned!
      </p>
      <Button disabled variant="outline" className="mt-5 rounded-full opacity-60">
        Notify me
      </Button>
    </div>
  );
};

/* ====== MY HUB TAB — library announcements feed ====== */
const MyHubTab = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: announcements = [], isLoading } = useQuery({
    queryKey: ['my-hub-announcements', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from('community_messages')
        .select('*')
        .eq('type', 'announcement')
        .order('created_at', { ascending: false })
        .limit(50);
      return data || [];
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel('my-hub-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'community_messages' }, (payload) => {
        if ((payload as any).new?.type === 'announcement') {
          queryClient.invalidateQueries({ queryKey: ['my-hub-announcements', user?.id] });
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [queryClient, user]);

  if (isLoading) return <div className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" /></div>;

  if (announcements.length === 0) {
    return (
      <div className="text-center py-16 px-4">
        <Megaphone className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
        <p className="font-medium text-foreground">No announcements yet</p>
        <p className="text-sm text-muted-foreground mt-1">When your library admin broadcasts an update, it'll show up here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 p-4">
      {announcements.map((a: any, i: number) => (
        <motion.div key={a.id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
          <Card className="border-0 shadow-xs">
            <CardContent className="p-4 flex gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
                <Megaphone className="w-5 h-5 text-accent" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-foreground whitespace-pre-wrap break-words">{a.content}</p>
                <p className="text-[10px] text-muted-foreground mt-1">{a.created_at ? format(new Date(a.created_at), 'd MMM, HH:mm') : ''}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
};

/* ====== REQUESTS TAB ====== */
const RequestsTab = () => {
  const { user } = useAuth();

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ['my-membership-requests', user?.id],
    queryFn: async () => {
      const { data } = await supabase.from('student_memberships').select('*, libraries(name)').eq('student_user_id', user!.id).order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!user,
  });

  if (isLoading) return <div className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" /></div>;

  if (requests.length === 0) {
    return (
      <div className="text-center py-16 px-4">
        <Inbox className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
        <p className="font-medium text-foreground">No requests</p>
        <p className="text-sm text-muted-foreground mt-1">Your membership requests will appear here</p>
      </div>
    );
  }

  return (
    <div className="space-y-2 p-4">
      {requests.map((req: any, i: number) => (
        <motion.div key={req.id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
          <Card className="border-0 shadow-xs">
            <CardContent className="p-3 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                req.status === 'approved' ? 'bg-green-500/10' : req.status === 'rejected' ? 'bg-destructive/10' : 'bg-accent/10'
              }`}>
                <Inbox className={`w-5 h-5 ${
                  req.status === 'approved' ? 'text-green-500' : req.status === 'rejected' ? 'text-destructive' : 'text-accent'
                }`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{req.libraries?.name || 'Library'}</p>
                <p className="text-[10px] text-muted-foreground">{req.subscription_type} • {format(new Date(req.created_at), 'd MMM yyyy')}</p>
              </div>
              <Badge variant={req.status === 'approved' ? 'default' : req.status === 'rejected' ? 'destructive' : 'secondary'} className="text-[10px]">
                {req.status}
              </Badge>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
};

export default StudentChatHub;
