import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowRight, ArrowLeft, Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { burstConfetti } from '@/lib/confetti';

interface Props {
  open: boolean;
  onComplete: () => void;
  onSwitchRole?: () => void;
}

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

const screenAnim = {
  initial: { opacity: 0, x: 24 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -24 },
  transition: { type: 'spring' as const, stiffness: 260, damping: 26 },
};

const StudentOnboarding = ({ open, onComplete, onSwitchRole }: Props) => {
  const { user, profile, refreshProfile } = useAuth();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    display_name: (profile as any)?.display_name || '',
    education_level: '',
    goals: [] as string[],
    city: (profile as any)?.city || '',
    pin_code: (profile as any)?.pin_code || '',
    area: (profile as any)?.area || '',
  });

  const totalSteps = 5;

  const next = () => setStep((s) => Math.min(s + 1, totalSteps - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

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
    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: form.display_name || (profile as any)?.display_name || 'Student',
        education_level: form.education_level || null,
        goals: form.goals,
        city: form.city || null,
        pin_code: form.pin_code || null,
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

        <div className="px-6 pb-6 min-h-[380px] flex flex-col">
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

            {/* 2. Who are you */}
            {step === 1 && (
              <motion.div key="s1" {...screenAnim} className="flex-1 flex flex-col">
                <div className="flex-1">
                  <div className="text-5xl mb-3">🎓</div>
                  <h2 className="text-xl font-bold text-foreground">You are?</h2>
                  <p className="text-xs text-muted-foreground mb-4">
                    Helps us show the right libraries & content for you.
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
                  <Button className="flex-1" onClick={next} disabled={!form.display_name.trim()}>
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

            {/* 4. Address */}
            {step === 3 && (
              <motion.div key="s3" {...screenAnim} className="flex-1 flex flex-col">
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
                      <Label className="text-xs">Local area / mohalla / village</Label>
                      <Input
                        value={form.area}
                        onChange={(e) => setForm({ ...form, area: e.target.value })}
                        placeholder="e.g. Boring Road, Kankarbagh"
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
                  <Button className="flex-1" onClick={next}>
                    Next <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {/* 5. Founder note */}
            {step === 4 && (
              <motion.div key="s4" {...screenAnim} className="flex-1 flex flex-col">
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
