import { useEffect, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import StudentBottomNav from '@/components/StudentBottomNav';
import { ArrowLeft, Star, Send, Loader2, Heart, MessageSquare, ListChecks, Inbox, CheckCircle2, Clock, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

type Tab = 'feedback' | 'review' | 'tracker';

const Feedback = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('feedback');

  // Feedback form state
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<string>('idea');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // Review form state
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [rLoading, setRLoading] = useState(false);

  // ── Tracker: load this user's submissions + any replies from team ──
  const { data: tracker = [], isLoading: trackerLoading } = useQuery({
    queryKey: ['my-feedback-tracker', user?.id],
    enabled: !!user && tab === 'tracker',
    queryFn: async () => {
      const { data: subs } = await supabase
        .from('community_messages')
        .select('id, content, type, created_at')
        .eq('user_id', user!.id)
        .in('type', ['feedback', 'review'])
        .order('created_at', { ascending: false })
        .limit(50);
      const submissions = subs || [];
      // any inbound message to me with text starting [REPLY] counts as a team reply
      const { data: replies } = await supabase
        .from('messages')
        .select('id, text, created_at, sender_id')
        .eq('receiver_id', user!.id)
        .order('created_at', { ascending: false })
        .limit(50);
      const teamReplies = (replies || []).filter((r) =>
        (r.text || '').startsWith('[REPLY]') || (r.text || '').startsWith('[NAVADHYAY]')
      );
      return submissions.map((s) => {
        const firstReply = teamReplies.find((r) => new Date(r.created_at).getTime() > new Date(s.created_at).getTime());
        const status: 'sent' | 'seen' | 'resolved' = firstReply
          ? (/(resolved|done|fixed|shipped)/i.test(firstReply.text) ? 'resolved' : 'seen')
          : 'sent';
        return { ...s, status, reply: firstReply };
      });
    },
  });

  // Realtime: refresh tracker when team replies come in
  useEffect(() => {
    if (!user || tab !== 'tracker') return;
    const ch = supabase
      .channel('feedback-tracker')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `receiver_id=eq.${user.id}` },
        () => queryClient.invalidateQueries({ queryKey: ['my-feedback-tracker', user.id] }),
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, tab, queryClient]);

  const submitFeedback = async () => {
    if (!user) return toast.error('Please sign in');
    if (!message.trim() || message.trim().length < 5) return toast.error('Please write a short message (5+ chars)');
    if (message.length > 1000) return toast.error('Please keep feedback under 1000 chars');
    setLoading(true);
    try {
      const subjectLine = subject.trim() ? `${subject.trim()} — ` : '';
      const content = `[${category.toUpperCase()}] ${subjectLine}${message.trim()}`;
      const { error } = await supabase
        .from('community_messages')
        .insert({ user_id: user.id, content, type: 'feedback' });
      if (error) throw error;
      toast.success('Thanks for the feedback! 💚 Track its status in My Tracker.');
      setSubject(''); setMessage(''); setCategory('idea');
      setTab('tracker');
      queryClient.invalidateQueries({ queryKey: ['my-feedback-tracker', user.id] });
    } catch (e: any) {
      toast.error(e.message || 'Could not send feedback');
    } finally {
      setLoading(false);
    }
    return undefined;
  };

  const submitReview = async () => {
    if (!user) return toast.error('Please sign in');
    if (!rating) return toast.error('Please pick a star rating');
    setRLoading(true);
    try {
      const content = `[REVIEW] ★${rating}/5 — ${reviewText.trim() || '(no comment)'}`;
      const { error } = await supabase
        .from('community_messages')
        .insert({ user_id: user.id, content, type: 'review' });
      if (error) throw error;
      toast.success('Thanks for rating Navadhyay! ⭐');
      setRating(0); setReviewText('');
      setTab('tracker');
      queryClient.invalidateQueries({ queryKey: ['my-feedback-tracker', user.id] });
    } catch (e: any) {
      toast.error(e.message || 'Could not send review');
    } finally {
      setRLoading(false);
    }
    return undefined;
  };

  const statusBadge = (s: 'sent' | 'seen' | 'resolved') => {
    if (s === 'resolved') return <span className="inline-flex items-center gap-1 text-[10px] bg-green-500/15 text-green-600 px-1.5 py-0.5 rounded-full"><CheckCircle2 className="w-3 h-3" /> Resolved</span>;
    if (s === 'seen') return <span className="inline-flex items-center gap-1 text-[10px] bg-blue-500/15 text-blue-600 px-1.5 py-0.5 rounded-full"><Eye className="w-3 h-3" /> Seen by team</span>;
    return <span className="inline-flex items-center gap-1 text-[10px] bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 px-1.5 py-0.5 rounded-full"><Clock className="w-3 h-3" /> Sent</span>;
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6 max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-xl font-bold text-foreground">Feedback Center</h1>
        </div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-0 shadow-xs mb-4 bg-accent/5">
            <CardContent className="p-3 flex items-center gap-3">
              <Heart className="w-5 h-5 text-accent shrink-0" />
              <div>
                <p className="text-sm font-semibold text-foreground">We read every message</p>
                <p className="text-xs text-muted-foreground">Track replies live, right here.</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-1.5 mb-4 bg-muted rounded-xl p-1">
          {[
            { key: 'feedback' as Tab, label: 'Feedback', icon: MessageSquare },
            { key: 'review' as Tab, label: 'Review', icon: Star },
            { key: 'tracker' as Tab, label: 'My Tracker', icon: ListChecks },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all ${
                tab === key ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>

        {/* ── Feedback tab ── */}
        {tab === 'feedback' && (
          <Card className="border-0 shadow-xs">
            <CardContent className="p-5 space-y-4">
              <div>
                <Label className="text-sm font-medium">Subject (optional)</Label>
                <Input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value.slice(0, 80))}
                  placeholder="e.g. Library search not working"
                  className="mt-1.5 h-10"
                />
              </div>

              <div>
                <Label className="text-sm font-medium">What kind of feedback?</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bug">🐛 Bug / Something broken</SelectItem>
                    <SelectItem value="idea">💡 Idea / Feature request</SelectItem>
                    <SelectItem value="other">📨 Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-sm font-medium">Tell us more</Label>
                <Textarea
                  placeholder="Describe what happened or what you'd love to see…"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="mt-1.5 min-h-[120px]"
                  maxLength={1000}
                />
                <p className="text-[10px] text-muted-foreground mt-1 text-right">{message.length}/1000</p>
              </div>

              <Button onClick={submitFeedback} disabled={loading || !message.trim()} className="w-full h-11 gap-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Send Feedback
              </Button>
            </CardContent>
          </Card>
        )}

        {/* ── Review tab ── */}
        {tab === 'review' && (
          <Card className="border-0 shadow-xs">
            <CardContent className="p-5 space-y-5">
              <div>
                <Label className="text-sm font-medium">How would you rate Navadhyay?</Label>
                <div className="flex items-center gap-1.5 mt-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      onMouseEnter={() => setHover(n)}
                      onMouseLeave={() => setHover(0)}
                      className="p-1 transition-transform hover:scale-110"
                      aria-label={`Rate ${n} stars`}
                    >
                      <Star
                        className={`w-9 h-9 ${
                          (hover || rating) >= n ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/40'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                {rating > 0 && (
                  <p className="text-xs font-medium text-muted-foreground mt-2">
                    {rating === 5 ? 'Loving it! ✨' : rating >= 4 ? 'Pretty good 👍' : rating >= 3 ? "It's okay" : rating >= 2 ? 'Could be better' : 'Sorry to hear 😔'}
                  </p>
                )}
              </div>

              <div>
                <Label className="text-sm font-medium">Anything you'd like to add?</Label>
                <Textarea
                  placeholder="Optional — share what you love or what to improve"
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value.slice(0, 500))}
                  className="mt-1.5 min-h-[90px]"
                />
              </div>

              <Button onClick={submitReview} disabled={rLoading || !rating} className="w-full h-11 gap-2">
                {rLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Star className="w-4 h-4 fill-current" />}
                Submit Review
              </Button>
            </CardContent>
          </Card>
        )}

        {/* ── Tracker tab ── */}
        {tab === 'tracker' && (
          <div className="space-y-3">
            {trackerLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-accent" /></div>
            ) : tracker.length === 0 ? (
              <Card className="border-0 shadow-xs">
                <CardContent className="p-8 text-center">
                  <Inbox className="w-10 h-10 text-muted-foreground/50 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">You haven't sent anything yet.</p>
                  <Button variant="link" className="mt-2" onClick={() => setTab('feedback')}>Send your first feedback →</Button>
                </CardContent>
              </Card>
            ) : (
              tracker.map((t: any, i: number) => (
                <motion.div key={t.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                  <Card className="border-0 shadow-xs">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <Badge variant="secondary" className="text-[10px] capitalize">{t.type}</Badge>
                        {statusBadge(t.status)}
                      </div>
                      <p className="text-sm text-foreground whitespace-pre-wrap break-words leading-relaxed">{t.content}</p>
                      <p className="text-[10px] text-muted-foreground mt-1.5">
                        {new Date(t.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </p>
                      {t.reply && (
                        <div className="mt-3 p-3 rounded-lg bg-accent/8 border-l-2 border-accent">
                          <p className="text-[10px] font-semibold text-accent mb-1">💬 Reply from Navadhyay team</p>
                          <p className="text-xs text-foreground whitespace-pre-wrap break-words">{t.reply.text.replace(/^\[(REPLY|NAVADHYAY)\]\s*/, '')}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              ))
            )}
          </div>
        )}

        <p className="text-center text-xs text-muted-foreground mt-6">
          Want detailed help? <button onClick={() => navigate('/student/help')} className="text-accent hover:underline font-medium">Visit Help & FAQ →</button>
        </p>
      </div>
      <StudentBottomNav />
    </div>
  );
};

export default Feedback;
