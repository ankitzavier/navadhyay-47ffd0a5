import brandLogo from '@/assets/navadhyay-logo.png';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ArrowRight, Shield, Loader2, Mail, Moon, Sun,
  BookOpen, BedDouble, GraduationCap, ShoppingBag, MapPin, Store,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useTheme } from '@/contexts/ThemeContext';
import AISearchBar from '@/components/landing/AISearchBar';
import LocationModeButtons from '@/components/landing/LocationModeButtons';
import { MASTER_EMAIL } from '@/lib/constants';

/* ---------------- Super admin shield (hidden) ---------------- */
const MasterAdminLogin = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [verifying, setVerifying] = useState(false);

  const sendCode = async () => {
    setSending(true);
    const { error } = await supabase.auth.signInWithOtp({ email: MASTER_EMAIL });
    setSending(false);
    if (error) toast.error(error.message);
    else { setSent(true); toast.success('Login code sent'); }
  };
  const verify = async () => {
    setVerifying(true);
    const { data, error } = await supabase.auth.verifyOtp({ email: MASTER_EMAIL, token: otp, type: 'email' });
    setVerifying(false);
    if (error) toast.error(error.message);
    else if (data.session) { toast.success('Welcome, Super Admin'); navigate('/master-admin'); }
  };
  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="opacity-30 hover:opacity-80 transition-opacity" aria-label="Super Admin">
        <Shield className="w-4 h-4 text-muted-foreground" />
      </button>
    );
  }
  return (
    <div className="mt-4 p-4 rounded-lg bg-card border border-border max-w-xs w-full">
      <div className="flex items-center gap-2 mb-3">
        <Shield className="w-4 h-4 text-accent" />
        <span className="text-xs font-bold tracking-wide uppercase">Super Admin</span>
      </div>
      <Input value={MASTER_EMAIL} readOnly className="text-xs bg-muted mb-2" />
      {!sent ? (
        <Button size="sm" className="w-full gap-2" onClick={sendCode} disabled={sending}>
          {sending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Mail className="w-3 h-3" />} Send code
        </Button>
      ) : (
        <>
          <Input placeholder="6-digit code" value={otp} onChange={e => setOtp(e.target.value)} maxLength={6}
            className="text-xs text-center tracking-[0.4em] mb-2" />
          <Button size="sm" className="w-full gap-2" onClick={verify} disabled={verifying || otp.length < 6}>
            {verifying ? <Loader2 className="w-3 h-3 animate-spin" /> : <ArrowRight className="w-3 h-3" />} Verify
          </Button>
        </>
      )}
    </div>
  );
};

const features = [
  { icon: BookOpen, title: 'Study libraries', body: 'Quiet seats near your pin code, with timings and facilities.' },
  { icon: BedDouble, title: 'PG & hostels', body: 'Rooms near your college or coaching, without brokers.' },
  { icon: GraduationCap, title: 'Coaching', body: 'Find coaching centres in your area and compare easily.' },
  { icon: ShoppingBag, title: 'Buy & sell books', body: 'Purani books aur notes — sasta kharido, aasaan becho.' },
];

const steps = [
  { n: '1', title: 'Area chuno', body: 'City, pin code ya mohalla daalo.' },
  { n: '2', title: 'Compare karo', body: 'Photos, price aur facilities dekho.' },
  { n: '3', title: 'Chat karo', body: 'Owner se seedha app mein baat — number private.' },
];

const fade = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5, ease: [0.2, 0.8, 0.2, 1] as const },
};

const Landing = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const goToAuth = (mode: 'login' | 'signup' = 'login') => navigate(`/auth?mode=${mode}`);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* NAV */}
      <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border/60">
        <div className="max-w-5xl mx-auto px-5 h-14 flex items-center justify-between">
          <button onClick={() => navigate('/')} className="flex items-center gap-2">
            <img src={brandLogo} alt="Navadhyay" className="w-8 h-8 rounded-lg" />
            <span className="font-semibold text-lg tracking-tight">Navadhyay</span>
          </button>
          <div className="flex items-center gap-1 sm:gap-2">
            <button onClick={toggleTheme} className="p-2 text-muted-foreground hover:text-foreground" aria-label="Toggle theme">
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Button variant="ghost" size="sm" onClick={() => goToAuth('login')}>Sign in</Button>
            <Button size="sm" className="rounded-full" onClick={() => goToAuth('signup')}>Get started</Button>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <header className="max-w-3xl mx-auto px-5 pt-16 md:pt-24 pb-14 text-center">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
            <MapPin className="w-3 h-3" /> Poore India mein, aapke pin code ke paas
          </div>
          <h1 className="mt-6 text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.08] text-balance">
            Library, PG, coaching —<br className="hidden sm:block" /> sab kuch paas mein.
          </h1>
          <p className="mt-5 text-base sm:text-lg text-muted-foreground max-w-xl mx-auto">
            Nearby study spaces dhoondo aur purani books buy &amp; sell karo. Students ke liye, bilkul free.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Button size="lg" className="rounded-full h-12 px-7 gap-2" onClick={() => goToAuth('signup')}>
              Get started — free <ArrowRight className="w-4 h-4" />
            </Button>
            <Button size="lg" variant="outline" className="rounded-full h-12 px-7" onClick={() => navigate('/student/explore')}>
              Explore nearby
            </Button>
          </div>
          <div className="mt-10 max-w-xl mx-auto text-left">
            <AISearchBar />
          </div>
          <div className="mt-5 flex justify-center">
            <LocationModeButtons />
          </div>
        </motion.div>
      </header>

      {/* FEATURES */}
      <section className="max-w-5xl mx-auto px-5 py-14">
        <motion.h2 {...fade} className="text-2xl md:text-3xl font-bold tracking-tight text-center">
          Jo chahiye, ek hi jagah
        </motion.h2>
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map(({ icon: Icon, title, body }, i) => (
            <motion.button
              key={title}
              {...fade}
              transition={{ ...fade.transition, delay: i * 0.05 }}
              onClick={() => goToAuth('signup')}
              className="text-left rounded-2xl border border-border bg-card p-5 hover:border-foreground/30 transition-colors"
            >
              <div className="h-10 w-10 rounded-xl bg-accent/10 flex items-center justify-center">
                <Icon className="w-5 h-5 text-accent" strokeWidth={1.7} />
              </div>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{body}</p>
            </motion.button>
          ))}
        </div>
      </section>

      {/* HOW */}
      <section className="max-w-5xl mx-auto px-5 py-14">
        <motion.h2 {...fade} className="text-2xl md:text-3xl font-bold tracking-tight text-center">
          3 simple steps
        </motion.h2>
        <div className="mt-10 grid md:grid-cols-3 gap-6">
          {steps.map(s => (
            <motion.div key={s.n} {...fade} className="text-center">
              <div className="mx-auto h-9 w-9 rounded-full border border-border flex items-center justify-center text-sm font-semibold">{s.n}</div>
              <h3 className="mt-3 font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* STUDENT CTA */}
      <section className="max-w-5xl mx-auto px-5 py-10">
        <motion.div {...fade} className="rounded-3xl bg-primary text-primary-foreground px-6 py-12 md:py-14 text-center">
          <h2 className="text-2xl md:text-4xl font-bold tracking-tight">Apna next chapter shuru karo.</h2>
          <p className="mt-3 text-primary-foreground/70">30 second mein free account.</p>
          <Button size="lg" onClick={() => goToAuth('signup')}
            className="mt-7 rounded-full h-12 px-8 gap-2 bg-background text-foreground hover:bg-background/90">
            Join as student <ArrowRight className="w-4 h-4" />
          </Button>
        </motion.div>
      </section>

      {/* OWNER / SELLER SWITCH */}
      <section className="max-w-5xl mx-auto px-5 pb-16">
        <motion.div {...fade} className="rounded-2xl border border-border bg-card p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="h-11 w-11 shrink-0 rounded-xl bg-accent/10 flex items-center justify-center">
            <Store className="w-5 h-5 text-accent" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold">Library, PG, hostel ya coaching chalate ho?</h3>
            <p className="text-sm text-muted-foreground">Seller / owner bano — free mein list karo aur local students tak pahuncho.</p>
          </div>
          <Button variant="outline" className="rounded-full gap-2" onClick={() => navigate('/admin')}>
            Become a seller <ArrowRight className="w-4 h-4" />
          </Button>
        </motion.div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-border">
        <div className="max-w-5xl mx-auto px-5 py-8 flex flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-3">
            <span>© {new Date().getFullYear()} Navadhyay</span>
            <MasterAdminLogin />
          </div>
          <div className="flex items-center gap-5">
            <a href="/privacy" className="hover:text-foreground">Privacy &amp; Terms</a>
            <a href="/admin" className="hover:text-foreground">For owners</a>
            <a href="mailto:hello@navadhyay.in" className="hover:text-foreground">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
