import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowRight, ArrowLeft, Loader2, Sparkles, AtSign } from 'lucide-react';
import { toast } from 'sonner';
import { burstConfetti } from '@/lib/confetti';

interface Props {
  open: boolean;
  onComplete: () => void;
  onSwitchRole?: () => void;
}

const FOUNDER_EMAIL = 'ankitzavier@gmail.com';

const EDUCATION_LEVELS = [
  { value: 'class_10', label: 'Class 10', emoji: '📘' },
  { value: 'class_12', label: 'Class 12', emoji: '📗' },
  { value: 'college', label: 'College', emoji: '🎓' },
  { value: 'job_prep', label: 'Govt Job Prep', emoji: '💼' },
  { value: 'working', label: 'Working / Other', emoji: '💪' },
];

const GOALS = [
  { value: 'jee', label: 'JEE', emoji: '🛠️' },
  { value: 'neet', label: 'NEET', emoji: '🩺' },
  { value: 'upsc', label: 'UPSC', emoji: '🏛️' },
  { value: 'bank', label: 'Bank / SSC', emoji: '🏦' },
  { value: 'boards', label: 'Board Exams', emoji: '📝' },
  { value: 'study', label: 'Just Study', emoji: '📚' },
];

const GENDERS = [
  { value: 'male', label: 'Male', emoji: '👨' },
  { value: 'female', label: 'Female', emoji: '👩' },
  { value: 'other', label: 'Other', emoji: '⚧' },
];

const screenAnim = {
  initial: { opacity: 0, x: 24 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -24 },
  transition: { type: 'spring' as const, stiffness: 260, damping: 26 },
};

const StudentOnboarding = ({ open, onComplete, onSwitchRole }: Props) => {
  const { user, profile, refreshProfile } = useAuth();
  const isFounder = (user?.email || '').toLowerCase() === FOUNDER_EMAIL;
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [form, setForm] = useState({
    display_name: (profile as any)?.display_name || '',
    username: ((profile as any)?.username || '').toLowerCase(),
    education_level: (profile as any)?.education_level || '',
    goals: ((profile as any)?.goals as string[]) || [],
    gender: (profile as any)?.gender || '',
    class_name: (profile as any)?.class_name || '',
    course: (profile as any)?.course || '',
    college_name: (profile as any)?.college_name || '',
    city: (profile as any)?.city || '',
    pin_code: (profile as any)?.pin_code || '',
    mohalla: (profile as any)?.mohalla || '',
    area: (profile as any)?.area || '',
  });

  // Pre-fill from profile when it loads / changes (resume onboarding without losing data)
  useEffect(() => {
    if (!profile) return;
    setForm((f) => ({
      ...f,
      display_name: f.display_name || (profile as any).display_name || '',
      username: (f.username || ((profile as any).username || '')).toLowerCase(),
      education_level: f.education_level || (profile as any).education_level || '',
      goals: f.goals.length ? f.goals : (((profile as any).goals as string[]) || []),
      gender: f.gender || (profile as any).gender || '',
      class_name: f.class_name || (profile as any).class_name || '',
      course: f.course || (profile as any).course || '',
      college_name: f.college_name || (profile as any).college_name || '',
      city: f.city || (profile as any).city || '',
      pin_code: f.pin_code || (profile as any).pin_code || '',
      mohalla: f.mohalla || (profile as any).mohalla || '',
      area: f.area || (profile as any).area || '',
    }));
  }, [profile]);

  // Steps: 0 Welcome · 1 Identity (name+username+education) · 2 Goal · 3 Gender · 4 Address · (5 Founder, founder only)
  const totalSteps = isFounder ? 6 : 5;

  const next = () => setStep((s) => Math.min(s + 1, totalSteps - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  // Live username availability check (debounced 300ms)
  useEffect(() => {
    const handle = form.username.replace(/^@/, '').trim().toLowerCase();
    const current = ((profile as any)?.username || '').toLowerCase();
    if (!handle) { setUsernameStatus('idle'); return; }
    if (handle === current) { setUsernameStatus('available'); return; }
    if (!/^[a-z0-9_]{3,20}$/.test(handle)) { setUsernameStatus('invalid'); return; }
    setUsernameStatus('checking');
    const t = setTimeout(async () => {
      const { data } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('username', handle)
        .maybeSingle();
      setUsernameStatus(data && data.user_id !== user?.id ? 'taken' : 'available');
    }, 300);
    return () => clearTimeout(t);
  }, [form.username, profile, user]);

  const toggleGoal = (g: string) => {
    setForm((f) => {
      const has = f.goals.includes(g);
      if (has) return { ...f, goals: f.goals.filter((x) => x !== g) };
      if (f.goals.length >= 3) {
        toast.info('Pick up to 3 goals');
        return f;
      }
      return { ...f, goals: [...f.goals, g] };
    });
  };

  const finish = async () => {
    if (!user) return;
    burstConfetti();
    setSaving(true);
    const cleanUsername = form.username.replace(/^@/, '').trim().toLowerCase() || null;
    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: form.display_name || (profile as any)?.display_name || 'Student',
        username: cleanUsername,
        education_level: form.education_level || null,
        goals: form.goals,
        gender: form.gender || null,
        class_name: form.class_name || null,
        course: form.course || null,
        college_name: form.college_name || null,
        city: form.city || null,
        pin_code: form.pin_code || null,
        mohalla: form.mohalla || null,
        area: form.area || null,
        onboarding_complete: true,
      } as any)
      .eq('user_id', user.id);
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await refreshProfile();
    toast.success('Welcome to Navadhyay! 💙');
    onComplete();
  };

  const usernameOk: boolean =
    usernameStatus === 'available' || (form.username === '' && usernameStatus === 'idle');
  const identityCanProceed: boolean =
    !!form.display_name.trim() && !!form.education_level && usernameOk;

  return (
    <Dialog open={open} onOpenChange={() => { /* locked until done */ }}>
      <DialogContent className="max-w-md p-0 overflow-hidden border-0 shadow-2xl [&>button]:hidden">
        {/* Progress dots */}
        <div className="px-5 pt-5 pb-3">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <div
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === step ? 'flex-[2] bg-accent' : i < step ? 'flex-1 bg-accent/60' : 'flex-1 bg-muted'
                }`}
              />
            ))}
          </div>
          <p className="text-[10px] text-muted-foreground mt-2 tracking-wider uppercase">
            Step {step + 1} of {totalSteps}
          </p>
        </div>

        <div className="px-6 pb-6 min-h-[420px] flex flex-col">
          <AnimatePresence mode="wait">
            {/* 1. Welcome */}
            {step === 0 && (
              <motion.div key="s0" {...screenAnim} className="flex-1 flex flex-col justify-between">
                <div className="text-center pt-6">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1, rotate: [0, -10, 10, 0] }}
                    transition={{ delay: 0.1, type: 'spring' }}
                    className="text-7xl mb-4"
                  >
                    👋
                  </motion.div>
                  <h2 className="text-2xl font-bold text-foreground mb-2">Padhai ka ek ghar.</h2>
                  <p className="text-sm text-muted-foreground leading-relaxed px-4">
                    Find a quiet seat. Track your hours. Crack your goal —
                    <br />
                    <span className="text-accent font-medium">all in one app.</span>
                  </p>
                </div>
                <div className="space-y-2">
                  <Button onClick={next} className="w-full h-12 text-base">
                    Chalo shuru karte hain ✨ <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                  {onSwitchRole && (
                    <button
                      onClick={onSwitchRole}
                      className="w-full text-[11px] text-muted-foreground hover:text-accent transition-colors"
                    >
                      Wrong account type? Switch to Admin
                    </button>
                  )}
                </div>
              </motion.div>
            )}

            {/* 2. Identity — name, username, education */}
            {step === 1 && (
              <motion.div key="s1" {...screenAnim} className="flex-1 flex flex-col">
                <div className="flex-1">
                  <div className="text-5xl mb-3">🎓</div>
                  <h2 className="text-xl font-bold text-foreground">You are?</h2>
                  <p className="text-xs text-muted-foreground mb-4">
                    Name + a unique @handle so friends can find you.
                  </p>
                  <div>
                    <Label className="text-xs">Your name</Label>
                    <Input
                      value={form.display_name}
                      onChange={(e) => setForm({ ...form, display_name: e.target.value })}
                      placeholder="What should we call you?"
                      className="mt-1 h-11"
                    />
                  </div>
                  <div className="mt-3">
                    <Label className="text-xs">Username (your @handle)</Label>
                    <div className="relative mt-1">
                      <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        value={form.username}
                        onChange={(e) =>
                          setForm({ ...form, username: e.target.value.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase() })
                        }
                        placeholder="yourname"
                        className="pl-9 h-11"
                        maxLength={20}
                      />
                    </div>
                    <p className="text-[10px] mt-1">
                      {usernameStatus === 'checking' && <span className="text-muted-foreground">Checking…</span>}
                      {usernameStatus === 'available' && form.username && <span className="text-green-600">✓ Available</span>}
                      {usernameStatus === 'taken' && <span className="text-destructive">✗ Already taken</span>}
                      {usernameStatus === 'invalid' && <span className="text-destructive">3-20 chars, letters/numbers/underscore only</span>}
                      {usernameStatus === 'idle' && !form.username && <span className="text-muted-foreground">Public profile: navadhyay.app/u/yourname</span>}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-4">
                    {EDUCATION_LEVELS.map((opt) => {
                      const active = form.education_level === opt.value;
                      return (
                        <button
                          key={opt.value}
                          onClick={() => setForm({ ...form, education_level: opt.value })}
                          className={`p-3 rounded-xl border-2 text-left transition-all ${
                            active
                              ? 'border-accent bg-accent/10'
                              : 'border-border hover:border-accent/40'
                          }`}
                        >
                          <div className="text-xl mb-0.5">{opt.emoji}</div>
                          <p className="text-xs font-medium text-foreground">{opt.label}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex gap-2 pt-4">
                  <Button variant="outline" className="flex-1" onClick={back}>
                    <ArrowLeft className="w-4 h-4" /> Back
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={next}
                    disabled={!identityCanProceed}
                  >
                    Next <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {/* 3. Goal */}
            {step === 2 && (
              <motion.div key="s2" {...screenAnim} className="flex-1 flex flex-col">
                <div className="flex-1">
                  <div className="text-5xl mb-3">🎯</div>
                  <h2 className="text-xl font-bold text-foreground">What's your goal?</h2>
                  <p className="text-xs text-muted-foreground mb-4">
                    Pick up to 3. We'll personalize your home feed.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {GOALS.map((g) => {
                      const active = form.goals.includes(g.value);
                      return (
                        <button
                          key={g.value}
                          onClick={() => toggleGoal(g.value)}
                          className={`p-3 rounded-xl border-2 text-left transition-all ${
                            active
                              ? 'border-accent bg-accent/10'
                              : 'border-border hover:border-accent/40'
                          }`}
                        >
                          <div className="text-xl mb-0.5">{g.emoji}</div>
                          <p className="text-xs font-medium text-foreground">{g.label}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex gap-2 pt-4">
                  <Button variant="outline" className="flex-1" onClick={back}>
                    <ArrowLeft className="w-4 h-4" /> Back
                  </Button>
                  <Button className="flex-1" onClick={next}>
                    {form.goals.length === 0 ? 'Skip' : 'Next'} <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {/* 4. Gender — for safer matching */}
            {step === 3 && (
              <motion.div key="s3" {...screenAnim} className="flex-1 flex flex-col">
                <div className="flex-1">
                  <div className="text-5xl mb-3">👥</div>
                  <h2 className="text-xl font-bold text-foreground">You identify as?</h2>
                  <p className="text-xs text-muted-foreground mb-4">
                    Helps us keep things <span className="text-accent font-medium">safe</span> — e.g. female-only library shifts.
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {GENDERS.map((g) => {
                      const active = form.gender === g.value;
                      return (
                        <button
                          key={g.value}
                          onClick={() => setForm({ ...form, gender: g.value })}
                          className={`p-4 rounded-xl border-2 text-center transition-all ${
                            active
                              ? 'border-accent bg-accent/10'
                              : 'border-border hover:border-accent/40'
                          }`}
                        >
                          <div className="text-3xl mb-1">{g.emoji}</div>
                          <p className="text-xs font-medium text-foreground">{g.label}</p>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    onClick={() => setForm({ ...form, gender: 'prefer_not' })}
                    className={`mt-3 w-full text-[11px] transition ${
                      form.gender === 'prefer_not' ? 'text-accent font-medium' : 'text-muted-foreground hover:text-accent'
                    }`}
                  >
                    Prefer not to say
                  </button>
                </div>
                <div className="flex gap-2 pt-4">
                  <Button variant="outline" className="flex-1" onClick={back}>
                    <ArrowLeft className="w-4 h-4" /> Back
                  </Button>
                  <Button className="flex-1" onClick={next}>
                    Next <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {/* 5. Address */}
            {step === 4 && (
              <motion.div key="s4" {...screenAnim} className="flex-1 flex flex-col">
                <div className="flex-1">
                  <div className="text-5xl mb-3">📍</div>
                  <h2 className="text-xl font-bold text-foreground">Where are you?</h2>
                  <p className="text-xs text-muted-foreground mb-4">
                    Hum tumhe tumhare <span className="text-accent font-medium">ilaake ki</span> best library dikhayenge.
                  </p>
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-xs">City</Label>
                        <Input
                          value={form.city}
                          onChange={(e) => setForm({ ...form, city: e.target.value })}
                          placeholder="e.g. Patna"
                          className="mt-1 h-11"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Pin code</Label>
                        <Input
                          value={form.pin_code}
                          onChange={(e) => setForm({ ...form, pin_code: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                          placeholder="800001"
                          inputMode="numeric"
                          maxLength={6}
                          className="mt-1 h-11"
                        />
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs">Mohalla / Locality</Label>
                      <Input
                        value={form.mohalla}
                        onChange={(e) => setForm({ ...form, mohalla: e.target.value })}
                        placeholder="e.g. Boring Road"
                        className="mt-1 h-11"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Local area / village (optional)</Label>
                      <Input
                        value={form.area}
                        onChange={(e) => setForm({ ...form, area: e.target.value })}
                        placeholder="e.g. Kankarbagh"
                        className="mt-1 h-11"
                      />
                    </div>
                    {!form.city && !form.pin_code && (
                      <p className="text-[11px] text-muted-foreground bg-muted/40 rounded-lg p-2">
                        💡 Without this we can't show seats near you. (You can skip and add later.)
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 pt-4">
                  <Button variant="outline" className="flex-1" onClick={back}>
                    <ArrowLeft className="w-4 h-4" /> Back
                  </Button>
                  {isFounder ? (
                    <Button className="flex-1" onClick={next}>
                      Next <ArrowRight className="w-4 h-4" />
                    </Button>
                  ) : (
                    <Button className="flex-1" onClick={finish} disabled={saving}>
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Let's go 🚀</>}
                    </Button>
                  )}
                </div>
              </motion.div>
            )}

            {/* 6. Founder note — visible only to founder account */}
            {step === 5 && isFounder && (
              <motion.div key="s5" {...screenAnim} className="flex-1 flex flex-col">
                <div className="flex-1">
                  <div className="text-center">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 200 }}
                      className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-accent to-primary flex items-center justify-center text-3xl mb-3 shadow-lg"
                    >
                      💙
                    </motion.div>
                    <h2 className="text-xl font-bold text-foreground">A note from Ankit</h2>
                    <p className="text-[11px] text-muted-foreground">Founder, Navadhyay</p>
                  </div>
                  <div className="mt-5 p-4 rounded-2xl bg-accent/5 border border-accent/20">
                    <p className="text-sm text-foreground leading-relaxed">
                      Hi {form.display_name || 'there'} 👋
                      <br />
                      <br />
                      Main bhi ek student tha. Quiet seat dhoondhna, padhai track karna —
                      yeh sab karna mushkil tha. Isi liye Navadhyay banaya — tumhare jaise
                      students ke liye.
                      <br />
                      <br />
                      <span className="inline-flex items-center gap-1 font-medium text-accent">
                        <Sparkles className="w-3.5 h-3.5" /> Aaj se shuru karo. Ek din tum bhi pahunch jaoge.
                      </span>
                    </p>
                  </div>
                </div>
                <div className="pt-4">
                  <Button onClick={finish} disabled={saving} className="w-full h-12 text-base">
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Let's go 🚀</>}
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default StudentOnboarding;
