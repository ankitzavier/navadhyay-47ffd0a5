import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { format, startOfToday } from 'date-fns';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, CheckCircle2, Clock, Video, ArrowLeft, ArrowRight } from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

const HOST_EMAIL = 'ankitzavier@gmail.com';
const SLOTS = ['10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '18:00', '18:30', '19:00', '19:30'];
const TOPICS = ['Listing setup help', 'Brand partnership', 'Subscription & pricing', 'Technical support', 'General discussion'];

const label12 = (t: string) => { const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${m.toString().padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`; };
const gcalStamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

const AdminShell = ({ children }: { children: ReactNode }) => <AdminLayout title="Book a Google Meet">{children}</AdminLayout>;
const GuestShell = ({ children }: { children: ReactNode }) => (
  <div className="min-h-screen bg-background pt-6"><h1 className="mx-auto max-w-2xl px-4 text-2xl font-semibold">Book a Google Meet</h1>{children}</div>
);

const BrandMeeting = () => {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [date, setDate] = useState<Date>();
  const [slot, setSlot] = useState('');
  const [form, setForm] = useState({ name: '', business: '', email: user?.email ?? '', phone: '', topic: TOPICS[0], notes: '' });

  const start = useMemo(() => {
    if (!date || !slot) return null;
    const [h, m] = slot.split(':').map(Number);
    const d = new Date(date); d.setHours(h, m, 0, 0); return d;
  }, [date, slot]);
  const end = start ? new Date(start.getTime() + 30 * 60000) : null;

  const calendarUrl = start && end ? 'https://calendar.google.com/calendar/render?' + new URLSearchParams({
    action: 'TEMPLATE',
    text: `Navadhyay meeting: ${form.business || form.name} — ${form.topic}`,
    dates: `${gcalStamp(start)}/${gcalStamp(end)}`,
    details: `Google Meet call with Navadhyay.\n\nName: ${form.name}\nBusiness: ${form.business}\nPhone: ${form.phone}\nTopic: ${form.topic}\nNotes: ${form.notes}`,
    location: 'Google Meet',
    add: [HOST_EMAIL, form.email].filter(Boolean).join(','),
  }).toString() : '#';

  const detailsValid = form.name.trim() && form.business.trim() && /\S+@\S+\.\S+/.test(form.email) && form.phone.trim().length >= 10;
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState<any[]>([]);

  const loadHistory = async () => {
    if (!user) return;
    const { data } = await supabase.from('brand_meetings').select('*').order('scheduled_at', { ascending: false }).limit(50);
    setHistory(data ?? []);
  };
  useEffect(() => { loadHistory(); }, [user?.id]);

  const submit = async () => {
    if (!detailsValid) { toast.error('Please fill name, business, valid email and phone'); return; }
    if (!start) return;
    setSaving(true);
    const row = { name: form.name.trim(), business: form.business.trim(), email: form.email.trim(),
      phone: form.phone.trim(), topic: form.topic, notes: form.notes.trim() || null, scheduled_at: start.toISOString(),
    };
    let { error } = user ? await supabase.from('brand_meetings').insert({ ...row, booked_by: user.id }) : { error: { message: 'guest' } as any };
    if (error) ({ error } = await supabase.from('brand_meetings').insert({ ...row, booked_by: null }));
    setSaving(false);
    if (error) { toast.error('Booking save nahi hui: ' + error.message); return; }
    toast.success('Meeting booked');
    loadHistory();
    setStep(3);
  };

  const Shell = user ? AdminShell : GuestShell;

  return (
    <Shell>
      <div className="mx-auto max-w-2xl space-y-4 p-4 pb-28">
        <div className="rounded-3xl bg-primary p-5 text-primary-foreground">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-foreground/15"><Video className="h-5 w-5" /></div>
            <div>
              <p className="font-semibold">30 min Google Meet</p>
              <p className="text-xs text-primary-foreground/75">Navadhyay team · Free · India time (IST)</p>
            </div>
          </div>
          <ol className="mt-5 grid grid-cols-3 gap-2 text-xs">
            {['Date & time', 'Details', 'Confirmed'].map((t, i) => {
              const n = i + 1;
              return (
                <li key={t} className="flex items-center gap-2">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-colors ${n <= step ? 'bg-primary-foreground text-primary' : 'bg-primary-foreground/20'}`}>
                    {n < step ? <CheckCircle2 className="h-4 w-4" /> : n}
                  </span>
                  <span className={n === step ? 'font-semibold' : 'text-primary-foreground/70'}>{t}</span>
                </li>
              );
            })}
          </ol>
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.25 }}>
            {step === 1 && (
              <Card><CardContent className="space-y-4 p-5">
                <h2 className="flex items-center gap-2 text-lg font-semibold"><CalendarDays className="h-5 w-5 text-primary" />Select date & time</h2>
                <div className="flex justify-center">
                  <Calendar mode="single" selected={date} onSelect={d => { setDate(d); setSlot(''); }} disabled={d => d < startOfToday()} className="pointer-events-auto rounded-xl border p-3" />
                </div>
                {date && (
                  <div className="space-y-2">
                    <p className="flex items-center gap-1 text-sm font-medium"><Clock className="h-4 w-4" />{format(date, 'EEEE, d MMM')} · IST</p>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {SLOTS.filter(s => { const [h, m] = s.split(':').map(Number); const d = new Date(date); d.setHours(h, m); return d > new Date(); }).map(s => (
                        <Button key={s} type="button" variant={slot === s ? 'default' : 'outline'} size="sm" className="h-10 rounded-full transition-transform active:scale-95" onClick={() => setSlot(s)}>{label12(s)}</Button>
                      ))}
                    </div>
                  </div>
                )}
                <Button className="w-full" disabled={!start} onClick={() => setStep(2)}>Continue <ArrowRight className="h-4 w-4" /></Button>
              </CardContent></Card>
            )}

            {step === 2 && (
              <Card><CardContent className="space-y-4 p-5">
                <h2 className="text-lg font-semibold">Your details</h2>
                {start && <p className="rounded-lg bg-muted p-3 text-sm">{format(start, 'EEE, d MMM yyyy')} · {label12(slot)} IST</p>}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1"><Label>Full name</Label><Input value={form.name} maxLength={80} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
                  <div className="space-y-1"><Label>Business / brand</Label><Input value={form.business} maxLength={100} onChange={e => setForm({ ...form, business: e.target.value })} /></div>
                  <div className="space-y-1"><Label>Email</Label><Input type="email" value={form.email} maxLength={120} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
                  <div className="space-y-1"><Label>Phone / WhatsApp</Label><Input type="tel" value={form.phone} maxLength={15} onChange={e => setForm({ ...form, phone: e.target.value.replace(/[^\d+ ]/g, '') })} /></div>
                </div>
                <div className="space-y-1"><Label>Topic</Label>
                  <Select value={form.topic} onValueChange={v => setForm({ ...form, topic: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{TOPICS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1"><Label>What should we discuss?</Label><Textarea rows={3} maxLength={500} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setStep(1)}><ArrowLeft className="h-4 w-4" />Back</Button>
                  <Button className="flex-1" onClick={submit} disabled={saving}>{saving ? 'Saving…' : 'Book meeting'}</Button>
                </div>
              </CardContent></Card>
            )}

            {step === 3 && start && (
              <Card><CardContent className="space-y-4 p-6 text-center">
                <motion.div initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }}>
                  <CheckCircle2 className="mx-auto h-14 w-14 text-primary" />
                </motion.div>
                <h2 className="text-xl font-semibold">Thank you, {form.name.split(' ')[0]}!</h2>
                <p className="text-sm text-muted-foreground">Your slot is selected for <b>{format(start, 'EEE, d MMM yyyy')}</b> at <b>{label12(slot)} IST</b>. Add it to Google Calendar to send the invite to {HOST_EMAIL} and confirm.</p>
                <div className="flex flex-col gap-2">
                  <Button asChild><a href={calendarUrl} target="_blank" rel="noopener noreferrer"><CalendarDays className="h-4 w-4" />Add to Google Calendar & send invite</a></Button>
                  <Button asChild variant="outline"><a href="https://meet.google.com/new" target="_blank" rel="noopener noreferrer"><Video className="h-4 w-4" />Open Google Meet</a></Button>
                  <Button variant="ghost" onClick={() => { setStep(1); setDate(undefined); setSlot(''); }}>Book another meeting</Button>
                </div>
              </CardContent></Card>
            )}
          </motion.div>
        </AnimatePresence>

        {user && <Card><CardContent className="space-y-3 p-5">
          <h2 className="text-lg font-semibold">Your meetings</h2>
          {history.length === 0 ? <p className="text-sm text-muted-foreground">Abhi koi meeting book nahi hui.</p> : history.map(m => {
            const past = new Date(m.scheduled_at) < new Date();
            return (
              <div key={m.id} className="flex items-center gap-3 rounded-2xl border border-border/70 bg-background p-3 text-sm transition-colors hover:bg-muted/40">
                <div className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl ${past ? 'bg-muted text-muted-foreground' : 'bg-primary/10 text-primary'}`}>
                  <span className="text-[10px] font-semibold uppercase leading-none">{format(new Date(m.scheduled_at), 'MMM')}</span>
                  <span className="text-lg font-bold leading-tight">{format(new Date(m.scheduled_at), 'd')}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{m.business} · {m.topic}</p>
                  <p className="text-muted-foreground">{format(new Date(m.scheduled_at), 'EEE · h:mm a')} IST</p>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${past ? 'bg-muted text-muted-foreground' : 'bg-primary/10 text-primary'}`}>{past ? 'Past' : 'Upcoming'}</span>
              </div>
            );
          })}
        </CardContent></Card>}
      </div>
    </Shell>
  );
};

export default BrandMeeting;
