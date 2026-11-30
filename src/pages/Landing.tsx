import LandingMenu from '@/components/landing/LandingMenu';
import MarketplaceShowcase from '@/components/landing/MarketplaceShowcase';
import LandingFaq, { studentFaqs } from '@/components/landing/LandingFaq';
import brandLogo from '@/assets/navadhyay-logo.png';
import studentDiscovery from '@/assets/landing/student-discovery.png';
import libraryStory from '@/assets/landing/library-problem-solution.png';
import hostelStory from '@/assets/landing/hostel-problem-solution.png';
import coachingStory from '@/assets/landing/coaching-problem-solution.png';
import booksStory from '@/assets/landing/books-problem-solution.png';
import confusedStudent from '@/assets/landing/confused-student-vector.png';
import realLibrary from '@/assets/landing/real-library.jpg';
import realPg from '@/assets/landing/real-pg.jpg';
import realBooks from '@/assets/landing/real-books.jpg';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ArrowRight, Shield, Loader2, Mail, Moon, Sun,
  MapPin, Store,
  Search, SlidersHorizontal, MessagesSquare, BadgeCheck, Instagram,
  Youtube, MessageCircle, LockKeyhole, CircleCheck, ChevronRight,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useTheme } from '@/contexts/ThemeContext';
import AISearchBar from '@/components/landing/AISearchBar';
import LocationModeButtons from '@/components/landing/LocationModeButtons';
import { MASTER_EMAIL } from '@/lib/constants';
import { StudentCategoryScene } from '@/components/landing/StudentCategoryScenes';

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
  { kind: 'library' as const, title: 'Study libraries', body: 'Seat, timing aur facilities dekho', query: 'library' },
  { kind: 'stay' as const, title: 'PG & hostels', body: 'College ke paas stay dhoondo', query: 'hostel' },
  { kind: 'coaching' as const, title: 'Coaching', body: 'Local options compare karo', query: 'coaching' },
  { kind: 'books' as const, title: 'Buy & sell books', body: 'Books aur notes ka marketplace', query: 'books' },
];

const steps = [
  { icon: Search, n: '01', title: 'Nearby dhoondo', body: 'City, pin code ya mohalla se search karo.' },
  { icon: SlidersHorizontal, n: '02', title: 'Details compare karo', body: 'Photos, price, timing aur facilities dekho.' },
  { icon: MessagesSquare, n: '03', title: 'Private chat karo', body: 'Number share kiye bina app mein baat karo.' },
  { icon: BadgeCheck, n: '04', title: 'Confidently choose karo', body: 'Sahi option save karo aur next step lo.' },
];

const stories = [
  {
    label: 'Study library',
    problem: 'Library milti hai, par seat, timing aur facilities ka pata nahi.',
    solution: 'Nearby libraries ko photos, timing, monthly price aur facilities ke saath compare karo.',
    detail: 'Pin code ya mohalla se search karke wahi options dekho jo tumhare daily route mein fit hote hain.',
    image: libraryStory,
    imageBounds: '96 156 422 868',
    alt: 'Student comparing nearby study library details',
    query: 'library',
  },
  {
    label: 'PG & hostel',
    problem: 'College ke paas safe PG ya hostel dhoondhna confusing hai.',
    solution: 'City, pin code aur local area se relevant stays ek jagah discover karo.',
    detail: 'Photos, rent aur facilities pehle dekho—broker clutter aur public phone-number sharing ke bina.',
    image: hostelStory,
    imageBounds: '201 307 427 664',
    alt: 'Student finding a PG or hostel near college',
    query: 'hostel',
  },
  {
    label: 'Coaching',
    problem: 'Sahi coaching ka comparison alag-alag jagah bikhra rehta hai.',
    solution: 'Apne area ke coaching options aur useful details ek clean view mein dekho.',
    detail: 'Location aur course need ke hisaab se shortlist karo, phir app ke andar enquiry bhejo.',
    image: coachingStory,
    imageBounds: '164 200 536 768',
    alt: 'Student comparing local coaching options',
    query: 'coaching',
  },
  {
    label: 'Books & notes',
    problem: 'Nayi books mehengi hain, aur purani books ghar par unused padi rehti hain.',
    solution: 'Students se affordable books aur notes kharido—or apni books aasaani se becho.',
    detail: 'Local marketplace mein useful study material dhoondo aur conversation private rakho.',
    image: booksStory,
    imageBounds: '0 96 1024 817',
    alt: 'Students buying and selling books and notes',
    query: 'books',
  },
];

const rotatingNeeds = ['Library chahiye?', 'PG chahiye?', 'Coaching chahiye?', 'Books chahiye?'];

const fade = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5, ease: [0.2, 0.8, 0.2, 1] as const },
};

const Landing = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const reduceMotion = useReducedMotion();
  const [needIndex, setNeedIndex] = useState(0);
  const goToAuth = (mode: 'login' | 'signup' = 'login') =>
    navigate(mode === 'signup' ? '/auth?role=student&mode=signup' : '/auth?mode=login');

  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setInterval(() => {
      setNeedIndex((current) => (current + 1) % rotatingNeeds.length);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  const explore = (query: string) => navigate(`/student/explore?q=${encodeURIComponent(query)}`);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button onClick={() => navigate('/')} className="flex items-center gap-2.5" aria-label="Navadhyay home">
            <img src={brandLogo} alt="Navadhyay" className="w-8 h-8 rounded-lg" />
            <span className="font-semibold text-lg tracking-tight">Navadhyay</span>
          </button>
          <div className="hidden lg:flex items-center gap-7 text-sm text-muted-foreground">
            <a href="#explore" className="hover:text-foreground transition-colors">Explore</a>
            <a href="#solutions" className="hover:text-foreground transition-colors">How it helps</a>
            <a href="#buy-sell" className="hover:text-foreground transition-colors">Buy &amp; Sell</a>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <button onClick={toggleTheme} className="p-2 text-muted-foreground hover:text-foreground" aria-label="Toggle theme">
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Button variant="ghost" size="sm" onClick={() => goToAuth('login')}>Sign in</Button>
            <Button size="sm" className="rounded-full" onClick={() => goToAuth('signup')}>Get started</Button>
            <LandingMenu audience="student" />
          </div>
        </div>
      </nav>

      <header className="relative overflow-hidden border-b border-border/60">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 pt-12 md:pt-20 pb-14 md:pb-20 grid lg:grid-cols-[1.08fr_0.92fr] items-center gap-4 lg:gap-10">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="relative z-10">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/70 px-3 py-1.5 text-xs text-muted-foreground">
            <MapPin className="w-3 h-3" /> Poore India mein, aapke pin code ke paas
            </div>
            <h1 className="mt-6 text-4xl sm:text-5xl md:text-6xl font-bold leading-[1.06] text-balance">
              Padhai ke liye sahi jagah, ab paas mein.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
              Nearby library, PG, hostel aur coaching dhoondo. Books aur notes student-to-student buy ya sell karo.
            </p>
            <div className="mt-6 h-10 flex items-center gap-2 text-lg sm:text-xl font-semibold overflow-hidden" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={rotatingNeeds[needIndex]}
                  initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -14 }}
                  transition={{ duration: 0.25 }}
                  className="text-accent"
                >
                  {rotatingNeeds[needIndex]}
                </motion.span>
              </AnimatePresence>
              <span>Sab ek hi jagah.</span>
            </div>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Button size="lg" className="h-12 px-7 gap-2" onClick={() => goToAuth('signup')}>
                Get started — free <ArrowRight className="w-4 h-4" />
              </Button>
              <Button size="lg" variant="outline" className="h-12 px-7" onClick={() => navigate('/student/explore')}>
                Explore nearby
              </Button>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="relative mx-auto w-full max-w-md lg:max-w-none"
          >
            <div className="absolute inset-x-10 bottom-5 h-24 rounded-full bg-accent/10 blur-3xl" aria-hidden="true" />
            <motion.img
              src={studentDiscovery}
              alt="Indian student discovering nearby study options with Navadhyay"
              width={1024}
              height={1024}
              className="relative w-full aspect-square object-contain"
              animate={reduceMotion ? undefined : { y: [0, -8, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            />
          </motion.div>
          <div className="lg:col-span-2 mt-2 max-w-3xl w-full mx-auto">
            <AISearchBar />
            <div className="mt-5 flex justify-center">
              <LocationModeButtons />
            </div>
          </div>
        </div>
      </header>

      <section id="explore" className="max-w-6xl mx-auto px-5 sm:px-6 py-16 md:py-20 scroll-mt-20">
        <motion.div {...fade} className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold uppercase text-accent">One student app</p>
          <h2 className="mt-3 text-3xl md:text-4xl font-bold text-balance">
          Jo chahiye, ek hi jagah
          </h2>
          <p className="mt-3 text-muted-foreground">Daily student life ke four essentials—simple, local aur connected.</p>
        </motion.div>
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {features.map(({ kind, title, body, query }, i) => (
            <motion.button
              key={title}
              {...fade}
              transition={{ ...fade.transition, delay: i * 0.05 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => explore(query)}
              className="group text-left rounded-2xl border border-border bg-card p-5 hover:border-accent/40 hover:shadow-soft transition-all"
            >
              <div className="relative h-28 flex items-center justify-center bg-muted/40 rounded-xl overflow-hidden">
                <StudentCategoryScene kind={kind} />
                <ChevronRight className="absolute right-3 top-3 w-4 h-4 text-muted-foreground group-hover:text-accent group-hover:translate-x-0.5 transition-all" />
              </div>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{body}</p>
            </motion.button>
          ))}
        </div>
      </section>

      <section id="solutions" className="border-y border-border/60 bg-card/40 scroll-mt-20">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 md:py-24">
          <motion.div {...fade} className="grid md:grid-cols-[0.9fr_1.1fr] items-center gap-8 md:gap-14">
            <motion.div
              className="flex justify-center w-full"
              animate={reduceMotion ? undefined : { y: [0, -6, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            >
              <img src={confusedStudent} alt="Confused student at a study table with books, holding a phone" width={1024} height={1024} loading="lazy" className="w-full max-w-sm rounded-3xl" />
            </motion.div>
            <div>
            <p className="text-xs font-semibold uppercase text-accent">Real student problems</p>
            <h2 className="mt-3 text-3xl md:text-5xl font-bold text-balance">Roz ki confusion ko clear choice mein badlo.</h2>
            <p className="mt-4 text-muted-foreground text-base md:text-lg">Navadhyay sirf listings nahi dikhata—tumhe apne area ke options samajhne aur compare karne mein help karta hai.</p>
            </div>
          </motion.div>

          <div className="mt-10 md:mt-16 divide-y divide-border/70">
            {stories.map((story, index) => (
              <motion.article
                key={story.label}
                {...fade}
                className="grid lg:grid-cols-2 items-center gap-8 lg:gap-16 py-12 md:py-20 first:pt-4"
              >
                <div className={index % 2 === 1 ? 'lg:order-2' : ''}>
                  <div className="inline-flex items-center rounded-full bg-accent/10 px-3 py-1.5 text-xs font-semibold text-accent">{story.label}</div>
                  <p className="mt-5 text-sm font-semibold text-muted-foreground">Problem</p>
                  <h3 className="mt-2 text-2xl md:text-4xl font-bold leading-tight text-balance">{story.problem}</h3>
                  <div className="mt-6 border-l-2 border-accent pl-5">
                    <p className="text-sm font-semibold text-accent">Navadhyay solution</p>
                    <p className="mt-2 text-lg font-semibold leading-relaxed">{story.solution}</p>
                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{story.detail}</p>
                  </div>
                  <Button variant="ghost" className="mt-6 px-0 gap-2 text-accent hover:text-accent" onClick={() => explore(story.query)}>
                    Explore {story.label.toLowerCase()} <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
                <motion.div
                  className={`relative mx-auto flex h-80 w-full max-w-md items-center justify-center md:h-96 ${index % 2 === 1 ? 'lg:order-1' : ''}`}
                  whileInView={reduceMotion ? undefined : { y: [6, -4, 0] }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.8 }}
                >
                  <svg viewBox={story.imageBounds} role="img" aria-label={story.alt} className="h-full w-full" preserveAspectRatio="xMidYMid meet">
                    <image href={story.image} width="1024" height="1024" />
                  </svg>
                </motion.div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <MarketplaceShowcase />

      <section className="max-w-6xl mx-auto px-5 sm:px-6 pt-16 md:pt-24">
        <motion.div {...fade} className="max-w-2xl">
          <p className="text-xs font-semibold uppercase text-accent">Real student life</p>
          <h2 className="mt-3 text-3xl md:text-4xl font-bold">Padhai, rehna aur books — sab ek jagah.</h2>
          <p className="mt-3 text-muted-foreground">Har din ki zarurat ke liye sahi jagah aur sahi log, tumhare apne area mein.</p>
        </motion.div>
        <div className="mt-10 grid md:grid-cols-3 gap-5">
          {[
            { img: realLibrary, title: 'Shaant study library', body: 'AC, WiFi aur fixed seat wali libraries pin code se dhoondo.', q: 'library' },
            { img: realPg, title: 'Safe PG aur hostel', body: 'Rent, facilities aur location compare karke chat se poochho.', q: 'pg' },
            { img: realBooks, title: 'Purani books, naya use', body: 'Seniors se sasti books lo, apni books bechkar kamao.', q: 'books' },
          ].map((c, i) => (
            <motion.button key={c.title} type="button" onClick={() => explore(c.q)} {...fade} transition={{ ...fade.transition, delay: i * 0.08 }}
              whileHover={reduceMotion ? undefined : { y: -4 }}
              className="group text-left rounded-3xl overflow-hidden border border-border bg-card">
              <div className="aspect-[4/3] overflow-hidden">
                <img src={c.img} alt={c.title} width={1024} height={768} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </div>
              <div className="p-5">
                <h3 className="font-semibold text-lg">{c.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{c.body}</p>
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-5 sm:px-6 py-16 md:py-24">
        <motion.div {...fade} className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold uppercase text-accent">Simple from search to choice</p>
          <h2 className="mt-3 text-3xl md:text-4xl font-bold">Dhoondo. Compare karo. Connect karo.</h2>
        </motion.div>
        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
          {steps.map(({ icon: Icon, n, title, body }, index) => (
            <motion.div key={n} {...fade} transition={{ ...fade.transition, delay: index * 0.06 }} className="relative">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-xl bg-accent/10 flex items-center justify-center"><Icon className="w-5 h-5 text-accent" /></div>
                <span className="text-xs font-semibold text-muted-foreground">{n}</span>
              </div>
              <h3 className="mt-4 font-semibold text-lg">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{body}</p>
            </motion.div>
          ))}
        </div>
        <motion.div {...fade} className="mt-14 rounded-2xl border border-border bg-card p-5 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="h-11 w-11 shrink-0 rounded-xl bg-success/10 flex items-center justify-center"><LockKeyhole className="w-5 h-5 text-success" /></div>
          <div className="flex-1">
            <h3 className="font-semibold">Tumhari privacy, pehle.</h3>
            <p className="mt-1 text-sm text-muted-foreground">Personal contact details public listing mein nahi dikhte. Enquiries aur conversations Navadhyay ke andar rehti hain.</p>
          </div>
          <div className="flex items-center gap-2 text-sm font-semibold text-success"><CircleCheck className="w-4 h-4" /> Private by design</div>
        </motion.div>
      </section>

      <section className="max-w-6xl mx-auto px-5 sm:px-6 pb-10">
        <motion.div {...fade} className="rounded-3xl bg-primary text-primary-foreground px-6 py-14 md:py-20 text-center overflow-hidden relative">
          <div className="absolute inset-x-0 top-0 h-px bg-primary-foreground/30" aria-hidden="true" />
          <h2 className="text-2xl md:text-4xl font-bold tracking-tight">Apna next chapter shuru karo.</h2>
          <p className="mt-3 text-primary-foreground/75">Student account free hai. Nearby options aur marketplace ek hi app mein.</p>
          <Button size="lg" onClick={() => goToAuth('signup')}
            className="mt-7 rounded-full h-12 px-8 gap-2 bg-background text-foreground hover:bg-background/90">
            Join as student <ArrowRight className="w-4 h-4" />
          </Button>
        </motion.div>
      </section>

      <section className="max-w-6xl mx-auto px-5 sm:px-6 pb-20">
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

      <LandingFaq items={studentFaqs} />
      <footer className="border-t border-border bg-card/40">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-12 md:py-16">
          <div className="grid sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] gap-10">
            <div>
              <div className="flex items-center gap-2.5">
                <img src={brandLogo} alt="" className="w-9 h-9 rounded-lg" />
                <span className="font-semibold text-lg">Navadhyay</span>
              </div>
              <p className="mt-4 text-sm text-muted-foreground leading-relaxed max-w-xs">Nearby study library, PG, hostel aur coaching dhoondo. Books aur notes buy ya sell karo.</p>
              <div className="mt-5 flex items-center gap-2">
                {[
                  { icon: Instagram, label: 'Instagram' },
                  { icon: Youtube, label: 'YouTube' },
                  { icon: MessageCircle, label: 'WhatsApp' },
                ].map(({ icon: Icon, label }) => (
                  <button key={label} type="button" disabled title={`${label} link coming soon`} aria-label={`${label} — coming soon`} className="h-10 w-10 rounded-full border border-border flex items-center justify-center text-muted-foreground disabled:opacity-50 disabled:cursor-not-allowed">
                    <Icon className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Explore</h3>
              <div className="mt-4 space-y-3 text-sm text-muted-foreground">
                <button onClick={() => explore('library')} className="block hover:text-foreground">Study libraries</button>
                <button onClick={() => explore('hostel')} className="block hover:text-foreground">PG &amp; hostels</button>
                <button onClick={() => explore('coaching')} className="block hover:text-foreground">Coaching</button>
                <button onClick={() => explore('books')} className="block hover:text-foreground">Books &amp; notes</button>
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Students</h3>
              <div className="mt-4 space-y-3 text-sm text-muted-foreground">
                <button onClick={() => goToAuth('signup')} className="block hover:text-foreground">Create account</button>
                <button onClick={() => goToAuth('login')} className="block hover:text-foreground">Sign in</button>
                <a href="#solutions" className="block hover:text-foreground">How it helps</a>
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Company</h3>
              <div className="mt-4 space-y-3 text-sm text-muted-foreground">
                <a href="/blog" className="block hover:text-foreground">Blog</a>
                <a href="/admin" className="block hover:text-foreground">For owners</a>
                <a href="/privacy" className="block hover:text-foreground">Privacy &amp; Terms</a>
                <a href="mailto:hello@navadhyay.in" className="block hover:text-foreground">Contact</a>
              </div>
            </div>
          </div>
          <div className="mt-12 pt-6 border-t border-border flex flex-wrap items-center justify-between gap-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-3">
              <span>© {new Date().getFullYear()} Navadhyay. Made for students in India.</span>
              <MasterAdminLogin />
            </div>
            <span>Navadhyay — tumhara safar, humara saath.</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
