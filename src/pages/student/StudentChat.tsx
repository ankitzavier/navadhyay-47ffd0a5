import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth as useAuthFull } from '@/contexts/AuthContext';
import StudentBottomNav from '@/components/StudentBottomNav';
import { ArrowLeft, Send, Loader2, MessageCircle } from 'lucide-react';

const StudentChat = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedLibrary, setSelectedLibrary] = useState<any>(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Get student's approved memberships to know which libraries to chat with
  const { data: memberships } = useQuery({
    queryKey: ['chat-memberships', user?.id],
    queryFn: async () => {
      const { data } = await supabase.from('student_memberships')
        .select('*, libraries(id, name, admin_id)')
        .eq('student_user_id', user!.id).eq('status', 'approved');
      return data || [];
    },
    enabled: !!user,
  });

  const activeLib = selectedLibrary || memberships?.[0]?.libraries;

  // Fetch messages for selected library
  const { data: chatMessages } = useQuery({
    queryKey: ['chat-messages', activeLib?.id, user?.id],
    queryFn: async () => {
      if (!activeLib || !user) return [];
      const { data } = await supabase.from('messages').select('*')
        .eq('library_id', activeLib.id)
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order('created_at', { ascending: true });
      return data || [];
    },
    enabled: !!activeLib && !!user,
  });

  // Realtime subscription
  useEffect(() => {
    if (!activeLib || !user) return;
    const channel = supabase.channel(`chat-${activeLib.id}`)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'messages',
        filter: `library_id=eq.${activeLib.id}`,
      }, () => {
        queryClient.invalidateQueries({ queryKey: ['chat-messages'] });
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [activeLib?.id, user?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const sendMessage = async () => {
    if (!message.trim() || !activeLib || !user) return;
    setSending(true);
    const { error } = await supabase.from('messages').insert({
      sender_id: user.id,
      receiver_id: activeLib.admin_id,
      library_id: activeLib.id,
      text: message.trim(),
    } as any);
    setSending(false);
    if (error) return;
    setMessage('');
    queryClient.invalidateQueries({ queryKey: ['chat-messages'] });
    // Push notification to admin
    await supabase.from('notifications').insert({
      user_id: activeLib.admin_id,
      title: 'New Message',
      message: `${profile?.display_name || 'A student'} sent you a message`,
      type: 'new_message',
    } as any);
  };

  return (
    <div className="min-h-screen bg-background pb-20 flex flex-col">
      <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-lg border-b border-border px-4 py-3">
        <div className="flex items-center gap-3 max-w-lg mx-auto">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <div>
            <h1 className="text-base font-bold text-foreground">{activeLib?.name || 'Chat'}</h1>
            <p className="text-[10px] text-muted-foreground">Library Admin</p>
          </div>
        </div>
      </div>

      {/* Library selector if multiple */}
      {memberships && memberships.length > 1 && (
        <div className="flex gap-2 px-4 py-2 overflow-x-auto max-w-lg mx-auto w-full">
          {memberships.map((m: any) => (
            <button key={m.id} onClick={() => setSelectedLibrary(m.libraries)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${activeLib?.id === m.libraries?.id ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'}`}>
              {m.libraries?.name}
            </button>
          ))}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 max-w-lg mx-auto w-full">
        {!memberships || memberships.length === 0 ? (
          <div className="text-center py-16">
            <MessageCircle className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground">Join a library to start chatting</p>
          </div>
        ) : (
          <div className="space-y-3">
            {chatMessages?.map((msg: any) => (
              <div key={msg.id} className={`flex ${msg.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm ${
                  msg.sender_id === user?.id
                    ? 'bg-accent text-accent-foreground rounded-br-md'
                    : 'bg-muted text-foreground rounded-bl-md'
                }`}>
                  <p>{msg.text}</p>
                  <p className={`text-[9px] mt-1 ${msg.sender_id === user?.id ? 'text-accent-foreground/60' : 'text-muted-foreground'}`}>
                    {new Date(msg.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input */}
      {activeLib && (
        <div className="sticky bottom-16 bg-background border-t border-border px-4 py-3">
          <div className="flex gap-2 max-w-lg mx-auto">
            <Input value={message} onChange={e => setMessage(e.target.value)} placeholder="Type a message..."
              className="flex-1 rounded-xl" onKeyDown={e => e.key === 'Enter' && sendMessage()} />
            <Button size="icon" onClick={sendMessage} disabled={sending || !message.trim()} className="rounded-xl shrink-0">
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      )}

      <StudentBottomNav />
    </div>
  );
};

export default StudentChat;
