import { useEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Copy, Loader2, MessageCircle, Pencil, Send, User, Phone, Calendar, IdCard,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';

interface MemberProfileSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  member: any | null;
  libraryId?: string;
  /** Initial tab to focus. Defaults to 'profile'. */
  initialTab?: 'profile' | 'chat';
}

/**
 * Slide-up sheet that lets an admin edit a member's record AND chat with the
 * linked student account in one place. Opened from member/registration cards
 * after approval.
 */
const MemberProfileSheet = ({ open, onOpenChange, member, libraryId, initialTab = 'profile' }: MemberProfileSheetProps) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'profile' | 'chat'>(initialTab);
  const [draft, setDraft] = useState<any>(null);
  const [messageText, setMessageText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setTab(initialTab); }, [initialTab, member?.id]);
  useEffect(() => { setDraft(member ? { ...member } : null); }, [member]);

  // Resolve linked student auth user via approved membership (so admin can chat)
  const { data: linkedStudent } = useQuery({
    queryKey: ['linked-student-user', member?.id],
    queryFn: async () => {
      if (!member || !libraryId) return null;
      const { data } = await supabase
        .from('student_memberships')
        .select('student_user_id')
        .eq('library_id', libraryId)
        .eq('unique_code', member.unique_code)
        .eq('status', 'approved')
        .maybeSingle();
      if (!data?.student_user_id) return null;
      const { data: profiles } = await supabase.rpc('get_member_profiles_for_admin', { _library_id: libraryId });
      const profile = (profiles as any[] | null)?.find((p: any) => p.user_id === data.student_user_id);
      return profile || { user_id: data.student_user_id };
    },
    enabled: !!member && !!libraryId && open,
  });

  const studentUserId = linkedStudent?.user_id;

  // Chat thread between admin and the linked student
  const { data: thread = [] } = useQuery({
    queryKey: ['member-chat-thread', user?.id, studentUserId],
    queryFn: async () => {
      if (!user || !studentUserId) return [];
      const { data } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${studentUserId}),and(sender_id.eq.${studentUserId},receiver_id.eq.${user.id})`)
        .order('created_at', { ascending: true });
      return data || [];
    },
    enabled: !!user && !!studentUserId && open && tab === 'chat',
  });

  // Realtime: refresh thread when new messages arrive
  useEffect(() => {
    if (!user || !studentUserId || !open) return;
    const ch = supabase
      .channel(`member-chat-${user.id}-${studentUserId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => {
        queryClient.invalidateQueries({ queryKey: ['member-chat-thread', user.id, studentUserId] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, studentUserId, open, queryClient]);

  // Auto-scroll to bottom on new message
  useEffect(() => {
    if (tab === 'chat') messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [thread.length, tab]);

  const saveMutation = useMutation({
    mutationFn: async (d: any) => {
      const { error } = await supabase
        .from('members')
        .update({
          name: d.name,
          phone: d.phone,
          subscription_type: d.subscription_type,
          shift_name: d.shift_name || null,
          status: d.status,
        })
        .eq('id', d.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members', libraryId] });
      toast.success('Saved');
    },
    onError: (e: any) => toast.error(e.message),
  });

  const sendMutation = useMutation({
    mutationFn: async (text: string) => {
      if (!user || !studentUserId) throw new Error('No recipient');
      const { error } = await supabase.from('messages').insert({
        sender_id: user.id,
        receiver_id: studentUserId,
        text,
        library_id: libraryId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setMessageText('');
      queryClient.invalidateQueries({ queryKey: ['member-chat-thread', user?.id, studentUserId] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const copyCode = (code?: string) => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    toast.success('Code copied');
  };

  if (!member) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[92vh] p-0 flex flex-col rounded-t-2xl">
        <SheetHeader className="px-4 pt-4 pb-3 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
              <User className="w-6 h-6 text-accent" />
            </div>
            <div className="flex-1 min-w-0 text-left">
              <SheetTitle className="text-base truncate">{member.name}</SheetTitle>
              <button
                onClick={() => copyCode(member.unique_code)}
                className="flex items-center gap-1 text-[11px] font-mono text-muted-foreground hover:text-foreground"
              >
                #{member.unique_code} <Copy className="w-3 h-3" />
              </button>
            </div>
            <Badge variant={member.status === 'active' ? 'default' : 'secondary'} className="capitalize">
              {member.status}
            </Badge>
          </div>
        </SheetHeader>

        <Tabs value={tab} onValueChange={(v) => setTab(v as 'profile' | 'chat')} className="flex-1 flex flex-col min-h-0">
          <TabsList className="grid grid-cols-2 mx-4 mt-3 shrink-0">
            <TabsTrigger value="profile" className="gap-1.5"><Pencil className="w-4 h-4" /> Edit</TabsTrigger>
            <TabsTrigger value="chat" className="gap-1.5">
              <MessageCircle className="w-4 h-4" /> Chat
              {!studentUserId && <span className="text-[9px] text-muted-foreground">(none)</span>}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="flex-1 overflow-y-auto p-4 space-y-4 mt-2">
            {draft && (
              <>
                <div>
                  <Label className="flex items-center gap-1.5"><User className="w-3.5 h-3.5 text-muted-foreground" /> Name</Label>
                  <Input value={draft.name || ''} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="mt-1" />
                </div>
                <div>
                  <Label className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-muted-foreground" /> Phone</Label>
                  <Input value={draft.phone || ''} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} className="mt-1" />
                </div>
                <div>
                  <Label className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-muted-foreground" /> Shift / Batch</Label>
                  <Input value={draft.shift_name || ''} onChange={(e) => setDraft({ ...draft, shift_name: e.target.value })} className="mt-1" placeholder="e.g. Morning, Batch A" />
                </div>
                <div>
                  <Label>Subscription</Label>
                  <Select value={draft.subscription_type} onValueChange={(v) => setDraft({ ...draft, subscription_type: v })}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="yearly">Yearly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Status</Label>
                  <Select value={draft.status} onValueChange={(v) => setDraft({ ...draft, status: v })}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                      <SelectItem value="suspended">Suspended</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="p-3 bg-muted/50 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1"><IdCard className="w-3 h-3" /> Unique Code</p>
                  <div className="flex items-center gap-2">
                    <p className="font-mono text-sm font-semibold text-foreground">#{draft.unique_code}</p>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => copyCode(draft.unique_code)}>
                      <Copy className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
                <Button
                  className="w-full"
                  onClick={() => saveMutation.mutate(draft)}
                  disabled={saveMutation.isPending}
                >
                  {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Save Changes
                </Button>
                {studentUserId && (
                  <Button variant="outline" className="w-full gap-2" onClick={() => setTab('chat')}>
                    <MessageCircle className="w-4 h-4" /> Open Chat
                  </Button>
                )}
              </>
            )}
          </TabsContent>

          <TabsContent value="chat" className="flex-1 flex flex-col min-h-0 mt-2">
            {!studentUserId ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center px-6 text-muted-foreground">
                <MessageCircle className="w-10 h-10 mb-2 opacity-50" />
                <p className="text-sm font-medium text-foreground">No linked student account</p>
                <p className="text-xs mt-1">This member was added manually and hasn't joined via the student app yet.</p>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
                  {thread.length === 0 ? (
                    <div className="text-center text-xs text-muted-foreground py-8">
                      No messages yet. Say hi 👋
                    </div>
                  ) : (
                    thread.map((m: any) => {
                      const mine = m.sender_id === user?.id;
                      return (
                        <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[78%] rounded-2xl px-3 py-2 text-sm ${
                            mine ? 'bg-accent text-accent-foreground rounded-br-sm' : 'bg-muted text-foreground rounded-bl-sm'
                          }`}>
                            <p className="whitespace-pre-wrap break-words">{m.text}</p>
                            <p className={`text-[9px] mt-0.5 ${mine ? 'text-accent-foreground/70' : 'text-muted-foreground'}`}>
                              {m.created_at ? format(new Date(m.created_at), 'HH:mm') : ''}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>
                <form
                  onSubmit={(e) => { e.preventDefault(); if (messageText.trim()) sendMutation.mutate(messageText.trim()); }}
                  className="border-t border-border p-2 flex items-center gap-2 bg-background"
                >
                  <Input
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Type a message…"
                    className="flex-1"
                  />
                  <Button type="submit" size="icon" disabled={!messageText.trim() || sendMutation.isPending}>
                    {sendMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </Button>
                </form>
              </>
            )}
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
};

export default MemberProfileSheet;
