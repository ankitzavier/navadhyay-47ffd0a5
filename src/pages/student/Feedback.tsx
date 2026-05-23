import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import StudentBottomNav from '@/components/StudentBottomNav';
import { ArrowLeft, Star, Send, Loader2, Heart } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

const MASTER_EMAIL = 'ankitzavier@gmail.com';

const Feedback = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [category, setCategory] = useState<string>('idea');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!user) return toast.error('Please sign in');
    if (!rating) return toast.error('Please rate your experience');
    if (!message.trim() || message.trim().length < 5) return toast.error('Please write a short message (5+ chars)');
    if (message.length > 1000) return toast.error('Please keep feedback under 1000 chars');

    setLoading(true);
    try {
      // 1. Save to community_messages with type='feedback'
      const content = `[${category.toUpperCase()}] ★${rating}/5 — ${message.trim()}`;
      const { error: insErr } = await supabase
        .from('community_messages')
        .insert({ user_id: user.id, content, type: 'feedback' });
      if (insErr) throw insErr;

      // 2. Notify the master admin (best-effort — find user_id by email isn't possible
      //    from client; instead notify any profile flagged as master via username convention).
      //    We notify ALL master admins by looking up profiles whose username matches the master.
      //    Fallback: just rely on the community_messages row being visible in master admin dashboard.
      try {
        const { data: masters } = await supabase
          .from('profiles_public')
          .select('user_id')
          .eq('username', 'ankitzavier');
        if (masters?.length) {
          await supabase.from('notifications').insert(
            masters.map((m) => ({
              user_id: m.user_id,
              title: '💬 New feedback received',
              message: `${profile?.display_name || 'A student'} sent ${rating}★ feedback (${category})`,
              type: 'feedback',
            })),
          );
        }
      } catch {
        // Non-blocking
      }

      toast.success('Thanks for the feedback! 💚');
      setRating(0);
      setMessage('');
      setCategory('idea');
      navigate('/student/more');
    } catch (e: any) {
      toast.error(e.message || 'Could not send feedback');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6 max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-xl font-bold text-foreground">Send Feedback</h1>
        </div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-0 shadow-sm mb-4 bg-accent/5">
            <CardContent className="p-4 flex items-center gap-3">
              <Heart className="w-5 h-5 text-accent shrink-0" />
              <div>
                <p className="text-sm font-semibold text-foreground">We read every message</p>
                <p className="text-xs text-muted-foreground">Your feedback shapes Navadhyay 🚀</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <Card className="border-0 shadow-sm mb-4">
          <CardContent className="p-5 space-y-5">
            {/* Rating */}
            <div>
              <Label className="text-sm font-medium">How was your experience?</Label>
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
                      className={`w-8 h-8 ${
                        (hover || rating) >= n ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/40'
                      }`}
                    />
                  </button>
                ))}
                {rating > 0 && (
                  <span className="ml-2 text-xs font-medium text-muted-foreground">
                    {rating === 5 ? 'Loving it! ✨' : rating >= 4 ? 'Pretty good 👍' : rating >= 3 ? 'It\'s okay' : rating >= 2 ? 'Could be better' : 'Sorry to hear 😔'}
                  </span>
                )}
              </div>
            </div>

            {/* Category */}
            <div>
              <Label className="text-sm font-medium">What kind of feedback?</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bug">🐛 Bug / Something broken</SelectItem>
                  <SelectItem value="idea">💡 Idea / Feature request</SelectItem>
                  <SelectItem value="praise">❤️ Praise</SelectItem>
                  <SelectItem value="other">📨 Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Message */}
            <div>
              <Label className="text-sm font-medium">What can we do better?</Label>
              <Textarea
                placeholder="Tell us anything…"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-1.5 min-h-[120px]"
                maxLength={1000}
              />
              <p className="text-[10px] text-muted-foreground mt-1 text-right">{message.length}/1000</p>
            </div>

            <Button onClick={submit} disabled={loading || !rating || !message.trim()} className="w-full h-11 gap-2">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Send Feedback
            </Button>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Want detailed help? <button onClick={() => navigate('/student/help')} className="text-accent hover:underline font-medium">Visit Help & FAQ →</button>
        </p>
      </div>
      <StudentBottomNav />
    </div>
  );
};

export default Feedback;
