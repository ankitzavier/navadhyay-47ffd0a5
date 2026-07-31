import brandLogo from '@/assets/navadhyay-logo.png';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ArrowRight, ArrowUpRight, Shield, Loader2, Mail, Menu, X, Moon, Sun,
  Building2, ScanLine, BarChart3, Sparkles, Quote, Compass, Wallet, BookOpen,
} from 'lucide-react';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import { useRef, useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useTheme } from '@/contexts/ThemeContext';
import featDiscoverImg from '@/assets/feature-discover.jpg';
import featQrImg from '@/assets/feature-qr-scan.jpg';
import featMarketImg from '@/assets/feature-marketplace.jpg';
import hostelPgImg from '@/assets/hostel-pg.jpg';
import MarkerErase from '@/components/landing/MarkerErase';
import AISearchBar from '@/components/landing/AISearchBar';
import RotatingCharacters from '@/components/landing/RotatingCharacters';
import FloatingAIButton from '@/components/landing/FloatingAIButton';
import LocationModeButtons from '@/components/landing/LocationModeButtons';
import HowItWorksStrip from '@/components/landing/HowItWorksStrip';
import ForOwnersCards from '@/components/landing/ForOwnersCards';
import FeatureTilesGrid from '@/components/landing/FeatureTilesGrid';

const MASTER_EMAIL = 'ankitzavier@gmail.com';

/* ---------------- Animated counter ---------------- */
function Counter({ to, suffix = '' }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const dur = 1400; const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      setN(Math.floor(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to]);
  return <span ref={ref}>{n.toLocaleString()}{suffix}</span>;
}

/* ---------------- Master admin shield (hidden) ---------------- */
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
    else if (data.session) { toast.success('Welcome, Master Admin'); navigate('/master-admin'); }
  };
  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="opacity-30 hover:opacity-80 transition-opacity" aria-label="Master Admin">
        <Shield className="w-4 h-4 text-muted-foreground" />
      </button>
    );
  }
  return (
    <div className="mt-4 p-4 rounded-lg bg-card border border-border max-w-xs w-full">
      <div className="flex items-center gap-2 mb-3">
        <Shield className="w-4 h-4 text-accent" />
        <span className="text-xs font-bold tracking-wide uppercase">Master Admin</span>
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

/* ---------------- Reusable bits ---------------- */
const Eyebrow = ({ children }: { children: React.ReactNode }) => (
  <div className="inline-flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.3em] text-muted-foreground">
    <span className="h-px w-8 bg-foreground/30" />
    {children}
  </div>
);

const howSteps = [
  { icon: Compass, kicker: 'Find', title: 'Discover by pincode', body: 'Libraries, PGs, coaching — all hyper-local to you.' },
  { icon: BookOpen, kicker: 'Book', title: 'Reserve your seat', body: 'Real-time seat map. Pay only when you sit.' },
  { icon: Wallet, kicker: 'Earn', title: 'Sell notes, earn extra', body: 'Side income from notes, tuitions and tasks.' },
];

const studentEditorial = [
  { kicker: 'Discovery', title: 'A library, mapped to your pincode.', body: 'Real-time seat availability, verified ratings, and a quiet corner you didn\'t know existed — three streets away.', img: featDiscoverImg },
  { kicker: 'Marketplace', title: 'Notes, rooms, tuitions — peer to peer.', body: 'Buy and sell what students actually need. No phone numbers exchanged. Just listings, chat, and trust.', img: featMarketImg },
  { kicker: 'Study Tools', title: 'A Pomodoro plant that grows with you.', body: 'Daily streaks, weekly leaderboards, and an AI tutor that doesn\'t blink. Built for the long study night.', img: featQrImg },
];

const ownerColumns = [
  { icon: ScanLine, title: 'QR Attendance', body: 'Paper registers, retired. Scan, check-in, done — exits auto-flip.' },
  { icon: BarChart3, title: 'Revenue Analytics', body: 'Peak hours, retention curves, daily summaries. The numbers you actually need.' },
  { icon: Building2, title: 'Live Seat Map', body: 'Green, red, yellow. Every shift, every seat — synced in real time.' },
  { icon: Sparkles, title: 'Auto Billing', body: 'Renewal reminders three days before expiry. No more chasing students.' },
];

/* ---------------- Page ---------------- */
const Landing = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [menu, setMenu] = useState(false);
  const scrollTo = (id: string) => {
    setMenu(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };
  const goToAuth = (mode: 'login' | 'signup' = 'login', label = 'Opening the app') => {
    setMenu(false);
    toast.success(`${label} — ${mode === 'signup' ? 'taking you to sign up…' : 'taking you to sign in…'}`);
    navigate(`/auth?mode=${mode}`);
  };

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-accent/30">
      {/* ===== NAV ===== */}
      <nav className="sticky top-0 z-50 bg-background/70 backdrop-blur-xl border-b border-border/60">
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 h-16 flex items-center justify-between">
          <button onClick={() => navigate('/')} className="flex items-center gap-2">
            <img src={brandLogo} alt="Navadhyay" className="w-9 h-9 rounded-xl shadow-sm" />
            <span className="font-display text-2xl italic tracking-tight">Navadhyay</span>
          </button>

          <div className="hidden md:flex items-center gap-8 text-sm">
            <button onClick={() => scrollTo('how')} className="text-muted-foreground hover:text-foreground transition-colors">How it works</button>
            <button onClick={() => scrollTo('students')} className="text-muted-foreground hover:text-foreground transition-colors">For Students</button>
            <button onClick={() => scrollTo('owners')} className="text-muted-foreground hover:text-foreground transition-colors">For Owners</button>
            <button onClick={() => scrollTo('contact')} className="text-muted-foreground hover:text-foreground transition-colors">Contact</button>
            <button onClick={toggleTheme} className="p-2 -m-2 text-muted-foreground hover:text-foreground transition-colors" aria-label="Toggle theme">
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Button variant="ghost" size="sm" onClick={() => goToAuth('login', 'Sign in')}>Sign in</Button>
            <Button size="sm" className="rounded-full gap-1.5 bg-gradient-indigo border-0" onClick={() => goToAuth('signup', 'Open the app')}>
              Open the app <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </div>

          <div className="flex md:hidden items-center gap-1">
            <button onClick={toggleTheme} className="p-2 text-muted-foreground" aria-label="Toggle theme">
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button onClick={() => setMenu(!menu)} className="p-2 text-foreground">
              {menu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
        <AnimatePresence>
          {menu && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              className="md:hidden border-t border-border bg-background overflow-hidden">
              <div className="px-6 py-5 space-y-3">
                {[
                  ['how', 'How it works'], ['students', 'For Students'], ['owners', 'For Owners'], ['contact', 'Contact'],
                ].map(([id, label]) => (
                  <button key={id} onClick={() => scrollTo(id)} className="block w-full text-left font-display text-2xl italic">{label}</button>
                ))}
                <div className="pt-3 grid grid-cols-2 gap-2">
                  <Button variant="outline" onClick={() => goToAuth('login', 'Sign in')}>Sign in</Button>
                  <Button className="bg-gradient-indigo border-0" onClick={() => goToAuth('signup', 'Open the app')}>Open app</Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* ===== HERO ===== */}
      <header className="relative overflow-hidden bg-gradient-hero">
        <div className="absolute inset-0 noise-overlay opacity-[0.04] pointer-events-none" />
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 pt-10 md:pt-16 pb-14 md:pb-20">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left: headline + AI bar */}
            <motion.div
              initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
              className="lg:col-span-7"
            >
              <div className="inline-flex items-center gap-2 text-[0.65rem] uppercase tracking-[0.35em] text-accent">
                <Sparkles className="w-3 h-3" /> Now with Navadhyay AI
              </div>

              <h1 className="font-display mt-5 text-[2.25rem] sm:text-5xl lg:text-[4rem] leading-[1.04] tracking-tight text-balance">
                Navadhyay —
                <br />
                tumhara safar,
                <br />
                <MarkerErase color="hsl(var(--accent))" className="pr-2">
                  <em className="not-italic">humara saath.</em>
                </MarkerErase>
              </h1>

              <p className="mt-4 text-sm sm:text-base text-accent font-medium">
                Find, learn, earn — all in Navadhyay.
              </p>

              <p className="mt-3 max-w-xl text-base sm:text-lg text-muted-foreground leading-relaxed">
                Library, PG, hostel dhoondo India mein kahin bhi — books becho, notes share karo, paisa kamao.
              </p>

              {/* Location mode — primary CTA, no signup needed */}
              <div className="mt-7">
                <div className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground mb-2.5">
                  Kahaan dhundna hai?
                </div>
                <LocationModeButtons />
              </div>


              {/* AI search bar — secondary, ask anything */}
              <div id="hero-ai" className="mt-5 max-w-xl">
                <AISearchBar />
              </div>

              {/* Secondary CTAs */}
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                <button onClick={() => goToAuth('login', 'Sign in')} className="text-foreground font-medium hover:text-accent transition-colors inline-flex items-center gap-1">
                  Sign in <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => scrollTo('students')} className="text-muted-foreground hover:text-foreground transition-colors">Browse libraries</button>
                <button onClick={() => scrollTo('owners')} className="text-muted-foreground hover:text-foreground transition-colors">For owners</button>
              </div>

              {/* Stats */}
              <div className="mt-10 grid grid-cols-3 max-w-md border-t border-border/60 pt-6">
                <div>
                  <div className="font-display text-3xl"><Counter to={120} suffix="+" /></div>
                  <div className="text-[0.65rem] uppercase tracking-[0.25em] text-muted-foreground mt-1">Libraries</div>
                </div>
                <div>
                  <div className="font-display text-3xl"><Counter to={4800} suffix="+" /></div>
                  <div className="text-[0.65rem] uppercase tracking-[0.25em] text-muted-foreground mt-1">Students</div>
                </div>
                <div>
                  <div className="font-display text-3xl"><Counter to={32} /></div>
                  <div className="text-[0.65rem] uppercase tracking-[0.25em] text-muted-foreground mt-1">Cities</div>
                </div>
              </div>
            </motion.div>

            {/* Right: rotating mini characters */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.15, ease: [0.2, 0.8, 0.2, 1] }}
              className="lg:col-span-5"
            >
              <RotatingCharacters />
            </motion.div>
          </div>
        </div>
      </header>

      {/* ===== STUDENT JOURNEY (6 animated steps) ===== */}
      <HowItWorksStrip />

      {/* ===== FEATURES GRID (6 animated tiles) ===== */}
      <FeatureTilesGrid />

      {/* ===== FOR OWNERS — animated 3-type cards ===== */}
      <ForOwnersCards />


      {/* ===== HOW IT WORKS ===== */}
      <section id="how" className="border-y border-border/60 bg-secondary/40">
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-16 md:py-24">
          <div className="flex items-end justify-between mb-12 border-b border-border/60 pb-5">
            <div>
              <Eyebrow>How it works</Eyebrow>
              <h2 className="font-display text-4xl md:text-6xl mt-3 leading-none">
                Find. Book.{' '}
                <MarkerErase color="hsl(var(--accent))" delay={1.2}>
                  <em className="not-italic">Earn.</em>
                </MarkerErase>
              </h2>
            </div>
          </div>
          <div className="grid md:grid-cols-3 gap-6 md:gap-8">
            {howSteps.map(({ icon: Icon, kicker, title, body }, i) => (
              <motion.div
                key={kicker}
                initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="bg-card border border-border rounded-2xl p-6 shadow-soft"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="h-10 w-10 rounded-xl bg-accent/10 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-accent" strokeWidth={1.75} />
                  </div>
                  <span className="font-display italic text-2xl text-muted-foreground/50">0{i + 1}</span>
                </div>
                <div className="text-[0.65rem] uppercase tracking-[0.3em] text-accent mb-2">{kicker}</div>
                <h3 className="font-display text-2xl leading-tight mb-2">{title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FOR STUDENTS ===== */}
      <section id="students" className="max-w-[1400px] mx-auto px-6 md:px-10 py-16 md:py-24">
        <div className="flex items-end justify-between mb-10 border-b border-border/60 pb-5">
          <div>
            <Eyebrow>For students</Eyebrow>
            <h2 className="font-display text-4xl md:text-5xl mt-3 leading-tight">The student section.</h2>
          </div>
          <div className="hidden md:block text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">Three features →</div>
        </div>

        <div className="space-y-14 md:space-y-20">
          {studentEditorial.map((s, i) => (
            <motion.article
              key={s.title}
              initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
              className={`grid md:grid-cols-12 gap-8 md:gap-12 items-center ${i % 2 ? 'md:[&>div:first-child]:order-2' : ''}`}
            >
              <div className="md:col-span-7">
                <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-border shadow-soft group">
                  <img src={s.img} alt={s.title} loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]" />
                  <div className="absolute top-4 left-4 bg-background/90 backdrop-blur rounded-full px-3 py-1 text-[0.6rem] uppercase tracking-[0.3em]">
                    No. 0{i + 1}
                  </div>
                </div>
              </div>
              <div className="md:col-span-5">
                <div className="text-[0.65rem] uppercase tracking-[0.35em] text-accent mb-3">{s.kicker}</div>
                <h3 className="font-display text-3xl md:text-4xl leading-[1.1] mb-4">{s.title}</h3>
                <p className="text-base text-muted-foreground leading-relaxed">{s.body}</p>
                <button onClick={() => goToAuth('signup', 'Open the app')} className="mt-5 inline-flex items-center gap-2 text-sm font-medium border-b border-foreground/30 pb-1 hover:border-foreground transition-colors">
                  Read more inside the app <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      {/* ===== PULL QUOTE — soft card, no full-bleed invert ===== */}
      <section className="max-w-[1100px] mx-auto px-6 md:px-10 pb-16 md:pb-24">
        <div className="rounded-2xl border border-border bg-secondary/40 px-6 md:px-14 py-14 md:py-20 text-center">
          <Quote className="w-8 h-8 mx-auto text-accent/60 mb-5" />
          <p className="font-display italic text-2xl md:text-3xl leading-snug text-balance text-foreground">
            "I stopped paying for tuition I didn't attend, found a library with my name on a seat, and sold last semester's notes to fund the next."
          </p>
          <div className="mt-6 text-[0.7rem] uppercase tracking-[0.35em] text-muted-foreground">— Aspirant, UPSC · Patna</div>
        </div>
      </section>


      {/* ===== FOR OWNERS ===== */}
      <section id="owners" className="max-w-[1400px] mx-auto px-6 md:px-10 py-16 md:py-24">
        <div className="grid md:grid-cols-12 gap-8 mb-10 items-end">
          <div className="md:col-span-7">
            <Eyebrow>For owners</Eyebrow>
            <h2 className="font-display text-4xl md:text-5xl mt-3 leading-tight">
              Run the library<br />like a business, <em className="italic">not</em> a register.
            </h2>
          </div>
          <p className="md:col-span-4 md:col-start-9 text-muted-foreground leading-relaxed">
            One operator dashboard for libraries, PG owners and coaching centres. Members, billing, attendance, analytics — finally in one place.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ownerColumns.map(({ icon: Icon, title, body }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
              className="rounded-2xl border border-border bg-card p-6 hover:bg-secondary/40 transition-colors"
            >
              <div className="flex items-start justify-between mb-6">
                <div className="h-10 w-10 rounded-xl bg-accent/10 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-accent" strokeWidth={1.6} />
                </div>
                <span className="font-display italic text-xl text-muted-foreground/50">0{i + 1}</span>
              </div>
              <h3 className="font-display text-xl leading-tight mb-2">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
            </motion.div>
          ))}
        </div>

        <div className="mt-12 grid md:grid-cols-2 gap-8 items-center bg-secondary/40 border border-border rounded-2xl p-6 md:p-10">
          <div>
            <Eyebrow>Also inside</Eyebrow>
            <h3 className="font-display text-3xl md:text-4xl mt-4 leading-tight">Hostels, PGs and coaching — listed without the broker.</h3>
            <p className="mt-4 text-muted-foreground">Direct enquiries through our chat. No phone numbers exposed. Verified badges for real listings.</p>
          </div>
          <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-border">
            <img src={hostelPgImg} alt="Hostels and PG listings" loading="lazy" className="h-full w-full object-cover" />
          </div>
        </div>

      </section>

      {/* ===== CLOSING — "Turn the page" (dark canvas, reversed marker erase) ===== */}
      <section id="contact" className="relative overflow-hidden bg-primary text-primary-foreground">
        {/* drifting indigo glows */}
        <motion.div
          className="absolute -top-32 -left-20 w-[420px] h-[420px] rounded-full bg-accent/30 blur-3xl"
          animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute -bottom-32 -right-20 w-[480px] h-[480px] rounded-full bg-accent/20 blur-3xl"
          animate={{ x: [0, -50, 0], y: [0, -30, 0] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div className="absolute inset-0 noise-overlay opacity-[0.08] pointer-events-none" />

        <div className="relative max-w-[1100px] mx-auto px-6 md:px-10 py-24 md:py-32 text-center">
          <div className="inline-flex items-center gap-2 text-[0.65rem] uppercase tracking-[0.4em] text-primary-foreground/60">
            <span className="h-px w-8 bg-primary-foreground/40" /> Chapter II
          </div>

          <h2 className="font-display mt-5 text-5xl md:text-7xl leading-[1.0] text-balance">
            <MarkerErase color="hsl(var(--accent))" direction="rtl" delay={0.6}>
              <em className="not-italic">Turn the page.</em>
            </MarkerErase>
          </h2>
          <p className="mt-6 text-lg text-primary-foreground/70 max-w-xl mx-auto font-display italic">
            Your next chapter opens here.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" onClick={() => goToAuth('signup', 'Start reading')}
              className="h-12 px-8 rounded-full bg-accent text-accent-foreground hover:bg-accent/90 border-0 shadow-luxe gap-2 text-base">
              Start reading <ArrowRight className="w-4 h-4" />
            </Button>
            <Button size="lg" variant="ghost" onClick={() => scrollTo('how')}
              className="h-12 px-6 rounded-full text-base text-primary-foreground hover:bg-primary-foreground/10">
              How it works
            </Button>
          </div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="bg-background">
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-16 grid md:grid-cols-12 gap-10">
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <img src={brandLogo} alt="Navadhyay" className="w-12 h-12 rounded-2xl shadow-md" />
              <div className="font-display text-3xl italic">Navadhyay</div>
            </div>
            <p className="mt-4 text-sm text-muted-foreground max-w-sm leading-relaxed">
              A quiet super-app for Indian students and the people who serve them. Pincode-local. Privacy-first.
            </p>
            <div className="mt-6"><MasterAdminLogin /></div>
          </div>
          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 text-sm">
            <div>
              <div className="text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground mb-4">Product</div>
              <ul className="space-y-2.5">
                <li><button onClick={() => scrollTo('students')} className="hover:text-accent">For students</button></li>
                <li><button onClick={() => scrollTo('owners')} className="hover:text-accent">For owners</button></li>
                <li><button onClick={() => goToAuth('login', 'Sign in')} className="hover:text-accent">Sign in</button></li>
              </ul>
            </div>
            <div>
              <div className="text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground mb-4">Company</div>
              <ul className="space-y-2.5">
                <li><button onClick={() => scrollTo('how')} className="hover:text-accent">How it works</button></li>
                <li><a href="mailto:hello@navadhyay.in" className="hover:text-accent">Contact</a></li>
              </ul>
            </div>
            <div>
              <div className="text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground mb-4">Legal</div>
              <ul className="space-y-2.5">
                <li><a href="/student/privacy" className="hover:text-accent">Privacy</a></li>
                <li><a href="/student/privacy" className="hover:text-accent">Terms</a></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="border-t border-border">
          <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-6 flex flex-wrap items-center justify-between gap-3 text-[0.7rem] uppercase tracking-[0.3em] text-muted-foreground">
            <span>© {new Date().getFullYear()} Navadhyay</span>
            <span>Made in India</span>
          </div>
        </div>
      </footer>

      {/* Floating AI assistant */}
      <FloatingAIButton />
    </div>
  );
};

export default Landing;
