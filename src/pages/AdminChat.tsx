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
import { Send, User, MessageCircle, Megaphone, Users, Loader2, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

const AdminChat = () => {
  const { user } = useAuth();
  const { data: library } = useLibrary();
  const queryClient = useQueryClient();
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [broadcasting, setBroadcasting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Get enrolled students for broadcast
  const { data: enrolledStudents } = useQuery({
    queryKey: ['enrolled-students', library?.id],
    queryFn: async () => {
      if (!library) return [];
      const { data } = await supabase
        .from('student_memberships')
        .select('student_user_id')
        .eq('library_id', library.id)
        .eq('status', 'approved');
      return data?.map(s => s.student_user_id) || [];
    },
    enabled: !!library,
  });

  // Get unique students who've messaged this admin
  const { data: conversations } = useQuery({
    queryKey: ['admin-conversations', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase
        .from('messages')
        .select('sender_id, receiver_id, text, created_at')
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order('created_at', { ascending: false });
      if (!data) return [];
      const studentMap = new Map<string, { lastMessage: string; lastTime: string; unread: number }>();
      for (const msg of data) {
        const studentId = msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;
        if (!studentMap.has(studentId)) {
          studentMap.set(studentId, { lastMessage: msg.text, lastTime: msg.created_at || '', unread: 0 });
        }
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

  // Get messages for selected student
  const { data: chatMessages } = useQuery({
    queryKey: ['admin-chat-messages', selectedStudent, user?.id],
    queryFn: async () => {
      if (!user || !selectedStudent) return [];
      const { data } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${selectedStudent}),and(sender_id.eq.${selectedStudent},receiver_id.eq.${user.id})`)
        .order('created_at', { ascending: true });
      return data || [];
    },
    enabled: !!user && !!selectedStudent,
  });

  // Realtime subscription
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

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const sendMessage = async () => {
    if (!message.trim() || !user || !selectedStudent || !library) return;
    setSending(true);
    const { error } = await supabase.from('messages').insert({
      sender_id: user.id,
      receiver_id: selectedStudent,
      library_id: library.id,
      text: message.trim(),
    });
    if (error) { setSending(false); return; }
    setMessage('');
    queryClient.invalidateQueries({ queryKey: ['admin-chat-messages', selectedStudent, user.id] });
    queryClient.invalidateQueries({ queryKey: ['admin-conversations', user.id] });
    setSending(false);
  };

  const sendBroadcast = async () => {
    if (!broadcastMsg.trim() || !user || !library || !enrolledStudents?.length) return;
    setBroadcasting(true);
    try {
      const messages = enrolledStudents.map(studentId => ({
        sender_id: user.id,
        receiver_id: studentId,
        library_id: library.id,
        text: `📢 ${broadcastMsg.trim()}`,
      }));
      const { error } = await supabase.from('messages').insert(messages);
      if (error) throw error;
      
      // Also create notification for each student
      const notifications = enrolledStudents.map(studentId => ({
        user_id: studentId,
        title: '📢 Announcement from ' + (library.name || 'Library'),
        message: broadcastMsg.trim(),
        type: 'announcement',
      }));
      await supabase.from('notifications').insert(notifications);

      toast.success(`Broadcast sent to ${enrolledStudents.length} students!`);
      setBroadcastMsg('');
      setBroadcastOpen(false);
      queryClient.invalidateQueries({ queryKey: ['admin-conversations', user.id] });
    } catch (err: any) {
      toast.error('Failed to send broadcast: ' + err.message);
    }
    setBroadcasting(false);
  };

  const selectedConv = conversations?.find(c => c.studentId === selectedStudent);

  return (
    <AdminLayout title="Messages">
      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Broadcast Button */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-muted-foreground">
            {enrolledStudents?.length || 0} enrolled students
          </p>
          <Dialog open={broadcastOpen} onOpenChange={setBroadcastOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <Megaphone className="w-4 h-4" />
                Broadcast to All
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-accent" />
                  Send Announcement
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="flex items-center gap-2 p-3 rounded-xl bg-muted">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    This message will be sent to <strong className="text-foreground">{enrolledStudents?.length || 0}</strong> enrolled students
                  </p>
                </div>
                <Textarea
                  placeholder="Type your announcement here..."
                  value={broadcastMsg}
                  onChange={e => setBroadcastMsg(e.target.value)}
                  className="min-h-[120px] rounded-xl"
                  maxLength={500}
                />
                <p className="text-xs text-muted-foreground text-right">{broadcastMsg.length}/500</p>
                <Button
                  className="w-full gap-2"
                  onClick={sendBroadcast}
                  disabled={broadcasting || !broadcastMsg.trim() || !enrolledStudents?.length}
                >
                  {broadcasting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  {broadcasting ? 'Sending...' : 'Send Broadcast'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-[calc(100vh-14rem)]">
          {/* Left: Conversation List */}
          <div className="md:col-span-1 overflow-y-auto space-y-2">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Conversations</h2>
            {!conversations || conversations.length === 0 ? (
              <div className="text-center py-12">
                <MessageCircle className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No messages yet</p>
                <p className="text-xs text-muted-foreground mt-1">Use broadcast to reach all students</p>
              </div>
            ) : conversations.map(conv => (
              <Card key={conv.studentId}
                className={`border-0 shadow-sm cursor-pointer transition-all ${selectedStudent === conv.studentId ? 'ring-2 ring-accent' : 'hover:shadow-md'}`}
                onClick={() => setSelectedStudent(conv.studentId)}>
                <CardContent className="p-3 flex items-center gap-3">
                  {conv.avatar ? (
                    <img src={conv.avatar} alt="" className="w-10 h-10 rounded-full object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center"><User className="w-4 h-4 text-accent" /></div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{conv.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{conv.lastMessage}</p>
                  </div>
                  <span className="text-[10px] text-muted-foreground">{conv.lastTime ? new Date(conv.lastTime).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : ''}</span>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Right: Chat View */}
          <div className="md:col-span-2 flex flex-col bg-card rounded-2xl border border-border overflow-hidden">
            {!selectedStudent ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <MessageCircle className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground">Select a conversation</p>
                  <p className="text-xs text-muted-foreground mt-1">or send a broadcast to all students</p>
                </div>
              </div>
            ) : (
              <>
                <div className="p-4 border-b border-border flex items-center gap-3">
                  {selectedConv?.avatar ? (
                    <img src={selectedConv.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center"><User className="w-4 h-4 text-accent" /></div>
                  )}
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
                  <Input value={message} onChange={e => setMessage(e.target.value)} placeholder="Type a reply..."
                    className="flex-1 h-11 rounded-xl" onKeyDown={e => e.key === 'Enter' && sendMessage()} />
                  <Button size="icon" className="h-11 w-11 rounded-xl" onClick={sendMessage} disabled={sending || !message.trim()}>
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminChat;
