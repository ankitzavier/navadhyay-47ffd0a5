import { useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from '@/components/AdminLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Send, CheckCircle2, Sparkles, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const FIXED_BUGS = [
  'Auto-create pending billing record when a new student is added',
  'Shift selection during student membership request',
  'Profit & Loss chart added in Analytics',
  'Expense filters by date and category',
  'Cleaner Admin Chat UI (General + Broadcast)',
  'Seats: numbers centered with bigger fonts; multi-shift assignments',
  'My Listings: add staff, books, services, equipment categories',
  'Quick browse menu added on dashboard',
];

const IMPROVEMENTS = [
  'Universal username (Instagram-style) for every user',
  'Faster realtime sync for billing & seats',
  'Mobile-friendly bottom navigation polish',
  'Dark mode contrast enhanced',
];

const SendFeedback = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const send = async () => {
    if (!user || !message.trim()) return;
    setSending(true);
    // Store as a community_message tagged feedback so master admin can see it
    const { error } = await supabase.from('community_messages').insert({
      user_id: user.id,
      content: `[FEEDBACK] ${subject || 'No subject'}\n${message.trim()}`,
      type: 'feedback',
    });
    setSending(false);
    if (error) { toast.error(error.message); return; }
    toast.success('Thanks! Your feedback was sent.');
    setSubject(''); setMessage('');
  };

  return (
    <AdminLayout title="Send Feedback">
      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground flex-1">Send Feedback</h1>
        </div>

        <Card className="border-0 shadow-xs mb-4">
          <CardContent className="p-4 space-y-3">
            <div>
              <Label className="text-xs">Subject (optional)</Label>
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g., Suggestion for billing" className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">Your message *</Label>
              <Textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Tell us what's working, what's not, or what you'd love to see..." rows={5} className="mt-1" />
            </div>
            <Button className="w-full gap-2" onClick={send} disabled={sending || !message.trim()}>
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Submit Feedback
            </Button>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xs mb-4">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-5 h-5 text-green-500" />
              <h2 className="font-semibold text-foreground">Recently Fixed</h2>
            </div>
            <ul className="space-y-2">
              {FIXED_BUGS.map((b, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <span className="text-green-500 mt-0.5">✓</span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-5 h-5 text-accent" />
              <h2 className="font-semibold text-foreground">Improvements</h2>
            </div>
            <ul className="space-y-2">
              {IMPROVEMENTS.map((b, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <span className="text-accent mt-0.5">★</span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default SendFeedback;
