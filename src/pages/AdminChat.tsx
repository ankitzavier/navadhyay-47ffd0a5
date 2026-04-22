import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLibrary } from '@/hooks/useLibrary';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from '@/components/AdminLayout';
import ChatTabBar from '@/components/chat/ChatTabBar';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Send, User, MessageCircle, Megaphone, Loader2, Search, Inbox, Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

type Tab = 'primary' | 'broadcast' | 'community' | 'requests';

const AdminChat = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: library } = useLibrary();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<Tab>('primary');

  // Pending membership requests (for badge on Requests tab)
  const { data: pendingCount = 0 } = useQuery({
    queryKey: ['admin-pending-requests-count', library?.id],
    enabled: !!library,
    staleTime: 30000,
    queryFn: async () => {
      const { count } = await supabase
        .from('student_memberships')
        .select('id', { count: 'exact', head: true })
        .eq('library_id', library!.id)
        .eq('status', 'pending');
      return count || 0;
    },
  });

  // Realtime: refresh request count when membership status changes
  useEffect(() => {
    if (!library) return;
    const channel = supabase
      .channel(`admin-chat-requests-${library.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'student_memberships', filter: `library_id=eq.${library.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['admin-pending-requests-count', library.id] }),
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [library, queryClient]);

  const tabs = [
    { key: 'primary' as Tab, icon: MessageCircle, label: 'Primary' },
    { key: 'broadcast' as Tab, icon: Megaphone, label: 'Broadcast' },
    { key: 'community' as Tab, icon: Users, label: 'Community' },
    { key: 'requests' as Tab, icon: Inbox, label: 'Requests', badge: pendingCount },
  ];

  return (
    <AdminLayout title="Messages">
      <ChatTabBar<Tab> tabs={tabs} active={activeTab} onChange={setActiveTab} />
      <div className="max-w-2xl mx-auto w-full px-4 py-4">
        {activeTab === 'primary' && <LibraryChat />}
        {activeTab === 'broadcast' && <OwnerBroadcastChannel />}
        {activeTab === 'community' && <CommunityFeed />}
        {activeTab === 'requests' && <RequestsList onOpen={() => navigate('/membership-requests')} />}
      </div>
    </AdminLayout>
  );
};

/* ========== LIBRARY CHAT (admin ↔ student DMs) ========== */
const LibraryChat = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: library } = useLibrary();
  const queryClient = useQueryClient();
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: searchResults } = useQuery({
    queryKey: ['user-search', userSearch],
    enabled: !!userSearch && userSearch.length >= 2,
    queryFn: async () => {
      const q = userSearch.trim().replace(/^@/, '');
      const { data } = await supabase
        .from('profiles')
        .select('user_id, display_name, avatar_url, username')
        .or(`username.ilike.%${q}%,display_name.ilike.%${q}%`)
        .limit(10);
      return (data || []).filter((p) => p.user_id !== user?.id);
    },
  });

  const { data: conversations } = useQuery({
    queryKey: ['admin-conversations', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from('messages')
        .select('sender_id, receiver_id, text, created_at')
        .or(`sender_id.eq.${user!.id},receiver_id.eq.${user!.id}`)
        .order('created_at', { ascending: false });
      if (!data) return [];
      const map = new Map<string, { lastMessage: string; lastTime: string }>();
      for (const msg of data) {
        const sid = msg.sender_id === user!.id ? msg.receiver_id : msg.sender_id;
        if (!map.has(sid)) map.set(sid, { lastMessage: msg.text, lastTime: msg.created_at || '' });
      }
      const ids = Array.from(map.keys());
      if (ids.length === 0) return [];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, display_name, avatar_url, username')
        .in('user_id', ids);
      return ids.map((id) => ({
        studentId: id,
        name: profiles?.find((p) => p.user_id === id)?.display_name || 'Student',
        avatar: profiles?.find((p) => p.user_id === id)?.avatar_url,
        username: profiles?.find((p) => p.user_id === id)?.username,
        ...map.get(id)!,
      }));
    },
  });

  const { data: chatMessages } = useQuery({
    queryKey: ['admin-chat-messages', selectedStudent, user?.id],
    enabled: !!user && !!selectedStudent,
    queryFn: async () => {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${user!.id},receiver_id.eq.${selectedStudent}),and(sender_id.eq.${selectedStudent},receiver_id.eq.${user!.id})`)
        .order('created_at', { ascending: true });
      return data || [];
    },
  });

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`admin-chat-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
        const msg = ((payload as any).new || (payload as any).old) as any;
        if (msg && (msg.sender_id === user.id || msg.receiver_id === user.id)) {
          queryClient.invalidateQueries({ queryKey: ['admin-chat-messages', selectedStudent, user.id] });
          queryClient.invalidateQueries({ queryKey: ['admin-conversations', user.id] });
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, selectedStudent, queryClient]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chatMessages]);

  const sendMessage = async () => {
    if (!message.trim() || !user || !selectedStudent || !library) return;
    setSending(true);
    await supabase.from('messages').insert({
      sender_id: user.id,
      receiver_id: selectedStudent,
      library_id: library.id,
      text: message.trim(),
    });
    setMessage('');
    queryClient.invalidateQueries({ queryKey: ['admin-chat-messages', selectedStudent, user.id] });
    queryClient.invalidateQueries({ queryKey: ['admin-conversations', user.id] });
    setSending(false);
  };

  const selectedConv = conversations?.find((c) => c.studentId === selectedStudent);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-[calc(100vh-16rem)]">
      <div className="md:col-span-1 overflow-y-auto space-y-2">
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            placeholder="Search @username or name..."
            className="pl-10 h-10 rounded-xl"
          />
        </div>
        {userSearch.length >= 2 && (
          <div className="space-y-1 mb-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider px-1">Search results</p>
            {searchResults?.length === 0 && <p className="text-xs text-muted-foreground px-1">No users found</p>}
            {searchResults?.map((p: any) => (
              <button
                key={p.user_id}
                onClick={() => { setSelectedStudent(p.user_id); setUserSearch(''); }}
                className="w-full p-2 rounded-lg hover:bg-muted flex items-center gap-2 text-left"
              >
                {p.avatar_url ? (
                  <img src={p.avatar_url} alt="" className="w-8 h-8 rounded-full object-cover" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center">
                    <User className="w-3.5 h-3.5 text-accent" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{p.display_name || 'User'}</p>
                  {p.username && <p className="text-[10px] text-accent truncate">@{p.username}</p>}
                </div>
              </button>
            ))}
          </div>
        )}
        <p className="text-xs text-muted-foreground mb-2">{conversations?.length || 0} conversations</p>
        {!conversations || conversations.length === 0 ? (
          <div className="text-center py-12">
            <MessageCircle className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No messages yet</p>
          </div>
        ) : conversations.map((conv: any) => (
          <Card
            key={conv.studentId}
            className={`border-0 shadow-sm transition-all cursor-pointer ${
              selectedStudent === conv.studentId ? 'ring-2 ring-accent' : 'hover:shadow-md'
            }`}
            onClick={() => setSelectedStudent(conv.studentId)}
          >
            <CardContent className="p-3 flex items-center gap-3">
              {conv.avatar ? (
                <img src={conv.avatar} alt="" className="w-10 h-10 rounded-full object-cover" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
                  <User className="w-4 h-4 text-accent" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{conv.name}</p>
                {conv.username && <p className="text-[10px] text-accent truncate">@{conv.username}</p>}
                <p className="text-xs text-muted-foreground truncate">{conv.lastMessage}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="md:col-span-2 flex flex-col bg-card rounded-2xl border border-border overflow-hidden">
        {!selectedStudent ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageCircle className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">Select a conversation or search a user above</p>
            </div>
          </div>
        ) : (
          <>
            <div className="p-4 border-b border-border flex items-center gap-3">
              {selectedConv?.avatar ? (
                <img src={selectedConv.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center">
                  <User className="w-4 h-4 text-accent" />
                </div>
              )}
              <div className="text-left">
                <p className="font-semibold text-foreground">{selectedConv?.name || 'User'}</p>
                {(selectedConv as any)?.username && (
                  <p className="text-[10px] text-accent">@{(selectedConv as any).username}</p>
                )}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {chatMessages?.map((msg: any) => (
                <div key={msg.id} className={`flex ${msg.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm ${
                      msg.sender_id === user?.id
                        ? 'bg-accent text-accent-foreground rounded-br-md'
                        : 'bg-muted text-foreground rounded-bl-md'
                    }`}
                  >
                    <p>{msg.text}</p>
                    <p className={`text-[10px] mt-1 ${msg.sender_id === user?.id ? 'text-accent-foreground/60' : 'text-muted-foreground'}`}>
                      {msg.created_at ? new Date(msg.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
            <div className="p-3 border-t border-border flex gap-2">
              <Input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 h-11 rounded-xl"
                onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              />
              <Button size="icon" className="h-11 w-11 rounded-xl" onClick={sendMessage} disabled={sending || !message.trim()}>
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

/* ========== MY HUB — Broadcast composer ========== */
const BroadcastHub = () => {
  const { user } = useAuth();
  const { data: library } = useLibrary();
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [broadcasting, setBroadcasting] = useState(false);

  const { data: enrolledStudents } = useQuery({
    queryKey: ['enrolled-students', library?.id],
    enabled: !!library,
    queryFn: async () => {
      const { data } = await supabase
        .from('student_memberships')
        .select('student_user_id')
        .eq('library_id', library!.id)
        .eq('status', 'approved');
      return data?.map((s) => s.student_user_id) || [];
    },
  });

  const sendBroadcast = async () => {
    if (!broadcastMsg.trim() || !user || !library || !enrolledStudents?.length) return;
    setBroadcasting(true);
    try {
      const messages = enrolledStudents.map((studentId) => ({
        sender_id: user.id,
        receiver_id: studentId,
        library_id: library.id,
        text: `📢 ${broadcastMsg.trim()}`,
      }));
      await supabase.from('messages').insert(messages);
      const notifications = enrolledStudents.map((studentId) => ({
        user_id: studentId,
        title: '📢 Announcement from ' + (library.name || 'Library'),
        message: broadcastMsg.trim(),
        type: 'announcement',
      }));
      await supabase.from('notifications').insert(notifications);
      toast.success(`Broadcast sent to ${enrolledStudents.length} students!`);
      setBroadcastMsg('');
    } catch (err: any) {
      toast.error(err.message);
    }
    setBroadcasting(false);
  };

  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center">
            <Megaphone className="w-6 h-6 text-accent" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Broadcast Message</h3>
            <p className="text-sm text-muted-foreground">
              Send to all {enrolledStudents?.length || 0} enrolled students
            </p>
          </div>
        </div>
        <Textarea
          placeholder="Type your announcement..."
          value={broadcastMsg}
          onChange={(e) => setBroadcastMsg(e.target.value)}
          className="min-h-[120px] rounded-xl"
          maxLength={500}
        />
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">{broadcastMsg.length}/500</p>
          <Button
            className="gap-2"
            onClick={sendBroadcast}
            disabled={broadcasting || !broadcastMsg.trim() || !enrolledStudents?.length}
          >
            {broadcasting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Send Broadcast
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

/* ========== COMMUNITY FEED (read + post) ========== */
const CommunityFeed = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [msg, setMsg] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['community-messages-admin'],
    queryFn: async () => {
      const { data } = await supabase
        .from('community_messages')
        .select('*')
        .eq('type', 'general')
        .order('created_at', { ascending: true })
        .limit(100);
      return data || [];
    },
  });

  const userIds = [...new Set(messages.map((m) => m.user_id))];
  const { data: profiles = [] } = useQuery({
    queryKey: ['community-profiles-admin', userIds.join(',')],
    enabled: userIds.length > 0,
    queryFn: async () => {
      const { data } = await supabase
        .from('profiles')
        .select('user_id, display_name, avatar_url')
        .in('user_id', userIds);
      return data || [];
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel('community-realtime-admin')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'community_messages' }, () => {
        queryClient.invalidateQueries({ queryKey: ['community-messages-admin'] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [queryClient]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = async () => {
    if (!msg.trim() || !user || sending) return;
    setSending(true);
    const { error } = await supabase
      .from('community_messages')
      .insert({ user_id: user.id, content: msg.trim(), type: 'general' });
    if (error) toast.error('Failed to send');
    else {
      setMsg('');
      queryClient.invalidateQueries({ queryKey: ['community-messages-admin'] });
    }
    setSending(false);
  };

  const getProfile = (uid: string) => profiles.find((p) => p.user_id === uid);

  return (
    <div className="flex flex-col h-[calc(100vh-16rem)]">
      <div className="flex-1 overflow-y-auto px-1 py-2">
        {isLoading ? (
          <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" /></div>
        ) : messages.length === 0 ? (
          <div className="text-center py-16">
            <Users className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="font-medium text-foreground">No community messages yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((m) => {
              const p = getProfile(m.user_id);
              const isMe = m.user_id === user?.id;
              return (
                <div key={m.id} className={`flex gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}>
                  {!isMe && (
                    <div className="w-7 h-7 rounded-full bg-accent/10 flex items-center justify-center shrink-0 mt-1">
                      {p?.avatar_url ? (
                        <img src={p.avatar_url} className="w-7 h-7 rounded-full object-cover" alt="" />
                      ) : (
                        <User className="w-3.5 h-3.5 text-accent" />
                      )}
                    </div>
                  )}
                  <div className={`max-w-[75%] px-3 py-2 rounded-2xl text-sm ${
                    isMe ? 'bg-accent text-accent-foreground rounded-br-md' : 'bg-muted text-foreground rounded-bl-md'
                  }`}>
                    {!isMe && <p className="text-[10px] font-medium text-accent mb-0.5">{p?.display_name || 'User'}</p>}
                    <p>{m.content}</p>
                    <p className={`text-[9px] mt-1 ${isMe ? 'text-accent-foreground/60' : 'text-muted-foreground'}`}>
                      {m.created_at ? format(new Date(m.created_at), 'HH:mm') : ''}
                    </p>
                  </div>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>
        )}
      </div>
      <div className="border-t border-border pt-3 flex gap-2">
        <Input
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
          placeholder="Reply to the community..."
          className="flex-1 rounded-xl"
          onKeyDown={(e) => e.key === 'Enter' && send()}
        />
        <Button size="icon" onClick={send} disabled={sending || !msg.trim()} className="rounded-xl shrink-0">
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </Button>
      </div>
    </div>
  );
};

/* ========== REQUESTS — pending memberships ========== */
const RequestsList = ({ onOpen }: { onOpen: () => void }) => {
  const { data: library } = useLibrary();

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ['admin-membership-requests-list', library?.id],
    enabled: !!library,
    queryFn: async () => {
      const { data } = await supabase
        .from('student_memberships')
        .select('*')
        .eq('library_id', library!.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      return data || [];
    },
  });

  if (isLoading) return <div className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" /></div>;

  if (requests.length === 0) {
    return (
      <div className="text-center py-16 px-4">
        <Inbox className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
        <p className="font-medium text-foreground">No pending requests</p>
        <p className="text-sm text-muted-foreground mt-1">New membership requests will appear here</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground mb-2">{requests.length} pending request(s)</p>
      {requests.map((req: any) => (
        <Card key={req.id} className="border-0 shadow-sm">
          <CardContent className="p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
              <Inbox className="w-5 h-5 text-accent" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">
                {req.subscription_type} membership request
              </p>
              <p className="text-[10px] text-muted-foreground">
                {format(new Date(req.created_at), 'd MMM yyyy, HH:mm')}
              </p>
            </div>
            <Badge variant="secondary" className="text-[10px]">pending</Badge>
          </CardContent>
        </Card>
      ))}
      <Button onClick={onOpen} variant="outline" className="w-full mt-3">
        Review & approve →
      </Button>
    </div>
  );
};

export default AdminChat;
