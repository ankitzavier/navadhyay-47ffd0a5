import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ArrowRight, ArrowUpRight, Shield, Loader2, Mail, Menu, X, Moon, Sun,
  BookOpen, Building2, ScanLine, BarChart3, Sparkles, Quote,
} from 'lucide-react';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import { useRef, useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useTheme } from '@/contexts/ThemeContext';
import heroImg from '@/assets/hero-students.jpg';
import featDiscoverImg from '@/assets/feature-discover.jpg';
import featQrImg from '@/assets/feature-qr-scan.jpg';
import featMarketImg from '@/assets/feature-marketplace.jpg';
import hostelPgImg from '@/assets/hostel-pg.jpg';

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
  const goToAuth = (label = 'Opening the app') => {
    setMenu(false);
    toast.success(`${label} — taking you to sign in…`);
    navigate('/auth');
  };

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-accent/30">
      {/* ===== NAV ===== */}
      <nav className="sticky top-0 z-50 bg-background/70 backdrop-blur-xl border-b border-border/60">
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 h-16 flex items-center justify-between">
          <button onClick={() => navigate('/')} className="flex items-baseline gap-2">
            <span className="font-display text-2xl italic tracking-tight">Navadhyay</span>
            <span className="hidden sm:block text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">— est. 2025</span>
          </button>

          <div className="hidden md:flex items-center gap-8 text-sm">
            <button onClick={() => scrollTo('vision')} className="text-muted-foreground hover:text-foreground transition-colors">Vision</button>
            <button onClick={() => scrollTo('students')} className="text-muted-foreground hover:text-foreground transition-colors">For Students</button>
            <button onClick={() => scrollTo('owners')} className="text-muted-foreground hover:text-foreground transition-colors">For Owners</button>
            <button onClick={() => scrollTo('contact')} className="text-muted-foreground hover:text-foreground transition-colors">Contact</button>
            <button onClick={toggleTheme} className="p-2 -m-2 text-muted-foreground hover:text-foreground transition-colors" aria-label="Toggle theme">
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Button variant="ghost" size="sm" onClick={() => goToAuth('Sign in')}>Sign in</Button>
            <Button size="sm" className="rounded-full gap-1.5 bg-gradient-indigo border-0" onClick={() => goToAuth('Open the app')}>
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
                  ['vision', 'Vision'], ['students', 'For Students'], ['owners', 'For Owners'], ['contact', 'Contact'],
                ].map(([id, label]) => (
                  <button key={id} onClick={() => scrollTo(id)} className="block w-full text-left font-display text-2xl italic">{label}</button>
                ))}
                <div className="pt-3 grid grid-cols-2 gap-2">
                  <Button variant="outline" onClick={() => { setMenu(false); navigate('/auth'); }}>Sign in</Button>
                  <Button className="bg-gradient-indigo border-0" onClick={() => { setMenu(false); navigate('/auth'); }}>Open app</Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* ===== HERO — Magazine cover ===== */}
      <header className="relative overflow-hidden bg-gradient-hero">
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 pt-10 md:pt-16 pb-14 md:pb-20">
          {/* Masthead row */}
          <div className="flex items-center justify-between text-[0.65rem] uppercase tracking-[0.35em] text-muted-foreground border-b border-border/60 pb-4 mb-10 md:mb-14">
            <span>Volume I · Issue 01</span>
            <span className="hidden sm:block">The Student Ecosystem</span>
            <span>Made in India</span>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left: feature article */}
            <motion.div
              initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
              className="lg:col-span-7"
            >
              <Eyebrow>The cover story</Eyebrow>
              <h1 className="font-display mt-6 text-[2.75rem] sm:text-6xl lg:text-[5.5rem] leading-[0.95] tracking-tight text-balance">
                Where every <em className="not-italic text-accent">student</em>,
                <br />
                every <em className="font-medium italic">library</em>,
                <br />
                meets at last.
              </h1>
              <p className="mt-8 max-w-xl text-lg text-muted-foreground leading-relaxed">
                Navadhyay is a single, quiet super-app for the Indian student — discovering libraries, hostels and tutors by pincode — and the operator running them.
              </p>

              <div className="mt-10 flex flex-wrap items-center gap-3">
                <Button size="lg" onClick={() => navigate('/auth')}
                  className="h-12 px-7 rounded-full bg-gradient-indigo border-0 shadow-luxe gap-2 text-base">
                  Start reading the story <ArrowRight className="w-4 h-4" />
                </Button>
                <Button size="lg" variant="ghost" onClick={() => scrollTo('students')}
                  className="h-12 px-6 rounded-full text-base gap-2 hover:bg-foreground/5">
                  Browse the issue
                </Button>
              </div>

              {/* Byline stats */}
              <div className="mt-12 grid grid-cols-3 max-w-md border-t border-border/60 pt-6">
                <div>
                  <div className="font-display text-3xl"><Counter to={120} suffix="+" /></div>
                  <div className="text-[0.65rem] uppercase tracking-[0.25em] text-muted-foreground mt-1">Libraries</div>
                </div>
                <div>
                  <div className="font-display text-3xl"><Counter to={4800} suffix="+" /></div>
                  <div className="text-[0.65rem] uppercase tracking-[0.25em] text-muted-foreground mt-1">Students</div>
                </div>
                <div>
                  <div className="font-display text-3xl"><Counter to={32} suffix=" pin" /></div>
                  <div className="text-[0.65rem] uppercase tracking-[0.25em] text-muted-foreground mt-1">Cities</div>
                </div>
              </div>
            </motion.div>

            {/* Right: cover image stack */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.15, ease: [0.2, 0.8, 0.2, 1] }}
              className="lg:col-span-5 relative"
            >
              <div className="relative aspect-[4/5] w-full">
                <div className="absolute -inset-6 bg-gradient-indigo opacity-20 blur-3xl rounded-full" />
                <div className="relative h-full w-full overflow-hidden rounded-sm border border-border shadow-luxe">
                  <img src={heroImg} alt="Students studying" className="h-full w-full object-cover grayscale-[20%] contrast-[1.05]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-6">
                    <div className="text-[0.65rem] uppercase tracking-[0.35em] text-background/80 dark:text-foreground/80 mb-2">Featured</div>
                    <div className="font-display italic text-2xl text-background dark:text-foreground">"A library found me, before I found it."</div>
                  </div>
                </div>
                {/* Floating label tag */}
                <div className="absolute -left-4 top-10 hidden md:block rotate-[-6deg] bg-card border border-border px-4 py-2 rounded-sm shadow-soft">
                  <div className="text-[0.6rem] uppercase tracking-[0.3em] text-muted-foreground">Cover</div>
                  <div className="font-display italic text-lg">No. 01</div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </header>

      {/* ===== VISION / LETTER FROM EDITOR ===== */}
      <section id="vision" className="border-y border-border/60 bg-secondary/40">
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-20 md:py-28 grid md:grid-cols-12 gap-10">
          <div className="md:col-span-4">
            <Eyebrow>Editor's note</Eyebrow>
            <h2 className="font-display text-4xl md:text-5xl italic mt-4 leading-tight">A quieter way to find your place to study.</h2>
          </div>
          <div className="md:col-span-7 md:col-start-6 space-y-5 text-lg leading-relaxed text-muted-foreground">
            <p className="first-letter:font-display first-letter:text-7xl first-letter:float-left first-letter:mr-3 first-letter:leading-[0.85] first-letter:text-foreground first-letter:italic">
              Indian students don't lack ambition — they lack infrastructure. The library two lanes away, the hostel with one quiet window, the tutor whose batch never fills — none of it is searchable, none of it talks to each other.
            </p>
            <p>
              Navadhyay is built for that gap. A single super-app, hyper-local by pincode, privacy-first by design — and equally a daily tool for the operator running the library, the PG, the coaching centre.
            </p>
            <p className="text-foreground font-display italic text-xl">— Made in India, for the next generation of Indian students.</p>
          </div>
        </div>
      </section>

      {/* ===== FOR STUDENTS — magazine feature spreads ===== */}
      <section id="students" className="max-w-[1400px] mx-auto px-6 md:px-10 py-20 md:py-28">
        <div className="flex items-end justify-between mb-14 border-b border-border/60 pb-6">
          <div>
            <Eyebrow>For students</Eyebrow>
            <h2 className="font-display text-5xl md:text-7xl mt-3 leading-none">The student section.</h2>
          </div>
          <div className="hidden md:block text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">Three features inside →</div>
        </div>

        <div className="space-y-20 md:space-y-28">
          {studentEditorial.map((s, i) => (
            <motion.article
              key={s.title}
              initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
              className={`grid md:grid-cols-12 gap-8 md:gap-12 items-center ${i % 2 ? 'md:[&>div:first-child]:order-2' : ''}`}
            >
              <div className="md:col-span-7">
                <div className="relative aspect-[16/10] overflow-hidden rounded-sm border border-border shadow-soft group">
                  <img src={s.img} alt={s.title} loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]" />
                  <div className="absolute top-4 left-4 bg-background/90 backdrop-blur px-3 py-1 text-[0.6rem] uppercase tracking-[0.3em]">
                    No. 0{i + 1}
                  </div>
                </div>
              </div>
              <div className="md:col-span-5">
                <div className="text-[0.65rem] uppercase tracking-[0.35em] text-accent mb-3">{s.kicker}</div>
                <h3 className="font-display text-4xl md:text-5xl leading-[1.05] mb-5">{s.title}</h3>
                <p className="text-lg text-muted-foreground leading-relaxed">{s.body}</p>
                <button onClick={() => navigate('/auth')} className="mt-6 inline-flex items-center gap-2 text-sm font-medium border-b border-foreground/40 pb-1 hover:border-foreground transition-colors">
                  Read more inside the app <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      {/* ===== PULL QUOTE ===== */}
      <section className="bg-foreground text-background">
        <div className="max-w-[1100px] mx-auto px-6 md:px-10 py-24 md:py-32 text-center">
          <Quote className="w-10 h-10 mx-auto opacity-40 mb-6" />
          <p className="font-display italic text-3xl md:text-5xl leading-tight text-balance">
            "I stopped paying for tuition I didn't attend, found a library with my name on a seat, and sold last semester's notes to fund the next."
          </p>
          <div className="mt-8 text-[0.7rem] uppercase tracking-[0.4em] opacity-70">— Aspirant, UPSC · Patna</div>
        </div>
      </section>

      {/* ===== FOR OWNERS — column layout ===== */}
      <section id="owners" className="max-w-[1400px] mx-auto px-6 md:px-10 py-20 md:py-28">
        <div className="grid md:grid-cols-12 gap-10 mb-14 items-end">
          <div className="md:col-span-7">
            <Eyebrow>For owners</Eyebrow>
            <h2 className="font-display text-5xl md:text-7xl mt-3 leading-[1.0]">
              Run the library<br/>like a business, <em className="italic">not</em> a register.
            </h2>
          </div>
          <p className="md:col-span-4 md:col-start-9 text-muted-foreground text-lg leading-relaxed">
            One operator dashboard for libraries, PG owners and coaching centres. Members, billing, attendance, analytics — finally in one place.
          </p>
        </div>

        {/* Magazine 4-column grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-border">
          {ownerColumns.map(({ icon: Icon, title, body }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
              className="border-b sm:border-r border-border last:border-r-0 [&:nth-child(2)]:lg:border-r-0 last:lg:border-r-0 p-8 group hover:bg-secondary/40 transition-colors"
            >
              <div className="flex items-start justify-between mb-8">
                <Icon className="w-6 h-6 text-accent" strokeWidth={1.5} />
                <span className="font-display italic text-2xl text-muted-foreground/60">0{i + 1}</span>
              </div>
              <h3 className="font-display text-2xl leading-tight mb-3">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
            </motion.div>
          ))}
        </div>

        {/* PG/coaching subline */}
        <div className="mt-16 grid md:grid-cols-2 gap-8 items-center bg-secondary/40 border border-border rounded-sm p-8 md:p-12">
          <div>
            <Eyebrow>Also inside</Eyebrow>
            <h3 className="font-display text-4xl md:text-5xl mt-4 leading-tight">Hostels, PGs and coaching — listed without the broker.</h3>
            <p className="mt-4 text-muted-foreground text-lg">Direct enquiries through our chat. No phone numbers exposed. Verified badges for real listings.</p>
          </div>
          <div className="relative aspect-[4/3] rounded-sm overflow-hidden border border-border">
            <img src={hostelPgImg} alt="Hostels and PG listings" loading="lazy" className="h-full w-full object-cover" />
          </div>
        </div>
      </section>

      {/* ===== CTA STRIP ===== */}
      <section id="contact" className="relative overflow-hidden border-y border-border bg-gradient-hero">
        <div className="max-w-[1100px] mx-auto px-6 md:px-10 py-20 md:py-28 text-center">
          <Eyebrow>Subscribe</Eyebrow>
          <h2 className="font-display text-5xl md:text-7xl mt-4 leading-[1.0] text-balance">
            Your next chapter, <em className="italic bg-gradient-indigo bg-clip-text text-transparent">opens here.</em>
          </h2>
          <p className="mt-6 text-lg text-muted-foreground max-w-xl mx-auto">
            Free for students, free for early operators. Install the app, set your pincode, find your seat.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" onClick={() => navigate('/auth')}
              className="h-12 px-8 rounded-full bg-gradient-indigo border-0 shadow-luxe gap-2 text-base">
              Open Navadhyay <ArrowRight className="w-4 h-4" />
            </Button>
            <Button size="lg" variant="ghost" onClick={() => scrollTo('vision')}
              className="h-12 px-6 rounded-full text-base hover:bg-foreground/5">
              Read the vision
            </Button>
          </div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="bg-background">
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-16 grid md:grid-cols-12 gap-10">
          <div className="md:col-span-5">
            <div className="font-display text-3xl italic">Navadhyay</div>
            <p className="mt-4 text-sm text-muted-foreground max-w-sm leading-relaxed">
              A magazine-shaped super-app for Indian students and the people who serve them. Pincode-local. Privacy-first.
            </p>
            <div className="mt-6"><MasterAdminLogin /></div>
          </div>
          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 text-sm">
            <div>
              <div className="text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground mb-4">Product</div>
              <ul className="space-y-2.5">
                <li><button onClick={() => scrollTo('students')} className="hover:text-accent">For students</button></li>
                <li><button onClick={() => scrollTo('owners')} className="hover:text-accent">For owners</button></li>
                <li><button onClick={() => navigate('/auth')} className="hover:text-accent">Sign in</button></li>
              </ul>
            </div>
            <div>
              <div className="text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground mb-4">Company</div>
              <ul className="space-y-2.5">
                <li><button onClick={() => scrollTo('vision')} className="hover:text-accent">Vision</button></li>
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
            <span>Vol. I · Issue 01</span>
            <span>Made in India</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
