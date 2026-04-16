import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLibrary } from '@/hooks/useLibrary';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from '@/components/AdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Send, User, MessageCircle, Megaphone, Users, Loader2, Store, Globe, Search } from 'lucide-react';
import { toast } from 'sonner';

const AdminChat = () => {
  const { user } = useAuth();
  const { data: library } = useLibrary();
  const queryClient = useQueryClient();
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [broadcasting, setBroadcasting] = useState(false);
  const [communityMsg, setCommunityMsg] = useState('');
  const [sendingCommunity, setSendingCommunity] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: enrolledStudents } = useQuery({
    queryKey: ['enrolled-students', library?.id],
    queryFn: async () => {
      if (!library) return [];
      const { data } = await supabase.from('student_memberships').select('student_user_id').eq('library_id', library.id).eq('status', 'approved');
      return data?.map(s => s.student_user_id) || [];
    },
    enabled: !!library,
  });

  const { data: conversations } = useQuery({
    queryKey: ['admin-conversations', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase.from('messages').select('sender_id, receiver_id, text, created_at').or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`).order('created_at', { ascending: false });
      if (!data) return [];
      const studentMap = new Map<string, { lastMessage: string; lastTime: string }>();
      for (const msg of data) {
        const studentId = msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;
        if (!studentMap.has(studentId)) studentMap.set(studentId, { lastMessage: msg.text, lastTime: msg.created_at || '' });
      }
      const studentIds = Array.from(studentMap.keys());
      if (studentIds.length === 0) return [];
      const { data: profiles } = await supabase.from('profiles').select('user_id, display_name, avatar_url').in('user_id', studentIds);
      return studentIds.map(id => ({
        studentId: id,
        name: profiles?.find(p => p.user_id === id)?.display_name || 'Student',
        avatar: profiles?.find(p => p.user_id === id)?.avatar_url,
        ...studentMap.get(id)!,
      }));
    },
    enabled: !!user,
  });

  const { data: chatMessages } = useQuery({
    queryKey: ['admin-chat-messages', selectedStudent, user?.id],
    queryFn: async () => {
      if (!user || !selectedStudent) return [];
      const { data } = await supabase.from('messages').select('*').or(`and(sender_id.eq.${user.id},receiver_id.eq.${selectedStudent}),and(sender_id.eq.${selectedStudent},receiver_id.eq.${user.id})`).order('created_at', { ascending: true });
      return data || [];
    },
    enabled: !!user && !!selectedStudent,
  });

  const { data: communityMessages } = useQuery({
    queryKey: ['community-messages'],
    queryFn: async () => {
      const { data } = await supabase.from('community_messages').select('*').order('created_at', { ascending: false }).limit(50);
      if (!data) return [];
      const userIds = [...new Set(data.map(d => d.user_id))];
      const { data: profiles } = await supabase.from('profiles').select('user_id, display_name').in('user_id', userIds);
      const profileMap = new Map((profiles || []).map(p => [p.user_id, p.display_name]));
      return data.map(d => ({ ...d, sender_name: profileMap.get(d.user_id) || 'User' }));
    },
  });

  const { data: listings } = useQuery({
    queryKey: ['discover-listings'],
    queryFn: async () => {
      const { data } = await supabase.from('listings').select('*').order('created_at', { ascending: false }).limit(20);
      return data || [];
    },
  });

  useEffect(() => {
    if (!user) return;
    const channel = supabase.channel(`admin-chat-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
        const msg = ((payload as any).new || (payload as any).old) as any;
        if (!msg) return;
        if (msg.sender_id === user.id || msg.receiver_id === user.id) {
          queryClient.invalidateQueries({ queryKey: ['admin-chat-messages', selectedStudent, user.id] });
          queryClient.invalidateQueries({ queryKey: ['admin-conversations', user.id] });
        }
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, selectedStudent, queryClient]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chatMessages]);

  const sendMessage = async () => {
    if (!message.trim() || !user || !selectedStudent || !library) return;
    setSending(true);
    await supabase.from('messages').insert({ sender_id: user.id, receiver_id: selectedStudent, library_id: library.id, text: message.trim() });
    setMessage('');
    queryClient.invalidateQueries({ queryKey: ['admin-chat-messages', selectedStudent, user.id] });
    queryClient.invalidateQueries({ queryKey: ['admin-conversations', user.id] });
    setSending(false);
  };

  const sendBroadcast = async () => {
    if (!broadcastMsg.trim() || !user || !library || !enrolledStudents?.length) return;
    setBroadcasting(true);
    try {
      const messages = enrolledStudents.map(studentId => ({ sender_id: user.id, receiver_id: studentId, library_id: library.id, text: `📢 ${broadcastMsg.trim()}` }));
      await supabase.from('messages').insert(messages);
      const notifications = enrolledStudents.map(studentId => ({ user_id: studentId, title: '📢 Announcement from ' + (library.name || 'Library'), message: broadcastMsg.trim(), type: 'announcement' }));
      await supabase.from('notifications').insert(notifications);
      toast.success(`Broadcast sent to ${enrolledStudents.length} students!`);
      setBroadcastMsg('');
    } catch (err: any) { toast.error(err.message); }
    setBroadcasting(false);
  };

  const sendCommunityMessage = async () => {
    if (!communityMsg.trim() || !user) return;
    setSendingCommunity(true);
    await supabase.from('community_messages').insert({ user_id: user.id, content: communityMsg.trim() });
    setCommunityMsg('');
    queryClient.invalidateQueries({ queryKey: ['community-messages'] });
    setSendingCommunity(false);
  };

  const selectedConv = conversations?.find(c => c.studentId === selectedStudent);

  const typeLabel = (t: string) => {
    const map: Record<string, string> = { coaching: '📚 Coaching', library: '📖 Library', pg: '🏠 PG', hostel: '🏨 Hostel', room_rent: '🏡 Room' };
    return map[t] || t;
  };

  return (
    <AdminLayout title="Messages">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <Tabs defaultValue="library" className="w-full">
          <TabsList className="w-full grid grid-cols-4 mb-4">
            <TabsTrigger value="library" className="text-xs">Library</TabsTrigger>
            <TabsTrigger value="broadcast" className="text-xs">Broadcast</TabsTrigger>
            <TabsTrigger value="marketplace" className="text-xs">Discover</TabsTrigger>
            <TabsTrigger value="community" className="text-xs">Community</TabsTrigger>
          </TabsList>

          {/* Library Chat Tab */}
          <TabsContent value="library">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-[calc(100vh-16rem)]">
              <div className="md:col-span-1 overflow-y-auto space-y-2">
                <p className="text-xs text-muted-foreground mb-2">{conversations?.length || 0} conversations</p>
                {!conversations || conversations.length === 0 ? (
                  <div className="text-center py-12">
                    <MessageCircle className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No messages yet</p>
                  </div>
                ) : conversations.map(conv => (
                  <Card key={conv.studentId}
                    className={`border-0 shadow-sm cursor-pointer transition-all ${selectedStudent === conv.studentId ? 'ring-2 ring-accent' : 'hover:shadow-md'}`}
                    onClick={() => setSelectedStudent(conv.studentId)}>
                    <CardContent className="p-3 flex items-center gap-3">
                      {conv.avatar ? <img src={conv.avatar} alt="" className="w-10 h-10 rounded-full object-cover" /> : <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center"><User className="w-4 h-4 text-accent" /></div>}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{conv.name}</p>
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
                      <p className="text-muted-foreground">Select a conversation</p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="p-4 border-b border-border flex items-center gap-3">
                      {selectedConv?.avatar ? <img src={selectedConv.avatar} alt="" className="w-8 h-8 rounded-full object-cover" /> : <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center"><User className="w-4 h-4 text-accent" /></div>}
                      <p className="font-semibold text-foreground">{selectedConv?.name || 'Student'}</p>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 space-y-3">
                      {chatMessages?.map((msg: any) => (
                        <div key={msg.id} className={`flex ${msg.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm ${msg.sender_id === user?.id ? 'bg-accent text-accent-foreground rounded-br-md' : 'bg-muted text-foreground rounded-bl-md'}`}>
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
                      <Input value={message} onChange={e => setMessage(e.target.value)} placeholder="Type a reply..." className="flex-1 h-11 rounded-xl" onKeyDown={e => e.key === 'Enter' && sendMessage()} />
                      <Button size="icon" className="h-11 w-11 rounded-xl" onClick={sendMessage} disabled={sending || !message.trim()}>
                        <Send className="w-4 h-4" />
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Broadcast Tab */}
          <TabsContent value="broadcast">
            <Card className="border-0 shadow-sm">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center">
                    <Megaphone className="w-6 h-6 text-accent" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">Broadcast Message</h3>
                    <p className="text-sm text-muted-foreground">Send to all {enrolledStudents?.length || 0} enrolled students</p>
                  </div>
                </div>
                <Textarea placeholder="Type your announcement..." value={broadcastMsg} onChange={e => setBroadcastMsg(e.target.value)} className="min-h-[120px] rounded-xl" maxLength={500} />
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">{broadcastMsg.length}/500</p>
                  <Button className="gap-2" onClick={sendBroadcast} disabled={broadcasting || !broadcastMsg.trim() || !enrolledStudents?.length}>
                    {broadcasting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    Send Broadcast
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Marketplace / Discover Tab */}
          <TabsContent value="marketplace">
            <div className="space-y-3">
              <Button variant="outline" className="w-full gap-2 mb-2" onClick={() => window.location.href = '/student/search'}>
                <Globe className="w-4 h-4" /> Browse All Libraries & Listings
              </Button>
              <p className="text-sm text-muted-foreground">{listings?.length || 0} listings nearby</p>
              {listings?.map((l: any) => (
                <Card key={l.id} className="border-0 shadow-sm">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-foreground text-sm">{l.title}</h3>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <Badge variant="secondary" className="text-[10px]">{typeLabel(l.type)}</Badge>
                          {l.price && <span className="text-xs text-muted-foreground">₹{l.price}</span>}
                          {l.city && <span className="text-xs text-muted-foreground">{l.city}</span>}
                        </div>
                        {l.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{l.description}</p>}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Community Tab */}
          <TabsContent value="community">
            <div className="space-y-3">
              <div className="flex gap-2">
                <Input value={communityMsg} onChange={e => setCommunityMsg(e.target.value)} placeholder="Share with community..." className="flex-1 h-11 rounded-xl" onKeyDown={e => e.key === 'Enter' && sendCommunityMessage()} />
                <Button size="icon" className="h-11 w-11 rounded-xl" onClick={sendCommunityMessage} disabled={sendingCommunity || !communityMsg.trim()}>
                  <Send className="w-4 h-4" />
                </Button>
              </div>
              <div className="space-y-2 max-h-[60vh] overflow-y-auto">
                {communityMessages?.map((msg: any) => (
                  <div key={msg.id} className="p-3 rounded-xl bg-card border border-border">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-6 h-6 rounded-full bg-accent/10 flex items-center justify-center text-[10px] font-bold text-accent">{(msg.sender_name || 'U')[0]}</div>
                      <span className="text-xs font-medium text-foreground">{msg.sender_name}</span>
                      <span className="text-[10px] text-muted-foreground ml-auto">{msg.created_at ? new Date(msg.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : ''}</span>
                    </div>
                    <p className="text-sm text-foreground pl-8">{msg.content}</p>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
};

export default AdminChat;
