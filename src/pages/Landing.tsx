import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BookOpen, Users, ScanLine, BarChart3, Shield, Zap, Search, Building2, Home, ArrowRight, CheckCircle, XCircle, Star, GraduationCap, PenLine, MessageCircle, Smartphone, Instagram, Twitter, Youtube, Linkedin, Loader2, Mail, Menu, X, Moon, Sun } from 'lucide-react';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import { useRef, useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useTheme } from '@/contexts/ThemeContext';
import heroImg from '@/assets/hero-students.jpg';
import problemStudentImg from '@/assets/problem-student.jpg';
import problemAdminImg from '@/assets/problem-admin.jpg';
import hostelPgImg from '@/assets/hostel-pg.jpg';
import featDiscoverImg from '@/assets/feature-discover.jpg';
import featQrImg from '@/assets/feature-qr-scan.jpg';
import featMarketImg from '@/assets/feature-marketplace.jpg';

function AnimatedCounter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    let start = 0;
    const duration = 1500;
    const step = target / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [isInView, target]);

  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>;
}

const studentFeatures = [
  { icon: Search, title: 'Find Libraries & Study Spaces', desc: 'Discover the best libraries near you with real-time seat availability' },
  { icon: Building2, title: 'Hostels & PG Listings', desc: 'Browse verified hostels, PGs and rooms with pricing and amenities' },
  { icon: PenLine, title: 'Sell Notes & Earn', desc: 'List your notes, offer tuition, rent rooms — earn while you study' },
  { icon: MessageCircle, title: 'AI Study Assistant', desc: 'Get instant help with Gemini-powered chatbot for any subject' },
  { icon: GraduationCap, title: 'Coaching Discovery', desc: 'Find coaching institutes and tutors near your location' },
  { icon: Smartphone, title: 'QR Attendance', desc: 'Scan and check in to your library — no paper, no hassle' },
];

const adminFeatures = [
  { icon: Users, title: 'Member Management', desc: 'Track members, subscriptions & attendance effortlessly' },
  { icon: ScanLine, title: 'QR Scanner', desc: 'Instant check-in/check-out with QR code scanning' },
  { icon: BarChart3, title: 'Analytics', desc: 'Revenue insights, peak hours & usage trends' },
  { icon: Shield, title: 'Seat Management', desc: 'Real-time seat availability & assignment' },
  { icon: Zap, title: 'Auto Billing', desc: 'Automated billing based on usage or subscription' },
  { icon: BookOpen, title: 'Multi-Library', desc: 'Manage multiple branches from one dashboard' },
];

const studentProblems = [
  { problem: "Can't find good study spaces nearby", solution: 'Search & compare libraries with real-time seat availability' },
  { problem: 'No idea about nearby hostels & PGs', solution: 'Browse hostels and PGs with pricing, amenities & reviews' },
  { problem: 'Manual registration & paper forms', solution: 'One-tap digital membership with instant QR code access' },
];

const adminProblems = [
  { problem: 'Paper registers & manual attendance', solution: 'QR-based digital check-in/check-out in seconds' },
  { problem: 'No tracking of revenue & peak hours', solution: 'Real-time analytics dashboard with actionable insights' },
  { problem: 'Manual billing errors & missed payments', solution: 'Automated billing with payment status tracking' },
];

const MASTER_EMAIL = 'ankitzavier@gmail.com';

const MasterAdminLogin = () => {
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [sending, setSending] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [verifying, setVerifying] = useState(false);

  const handleSendCode = async () => {
    setSending(true);
    const { error } = await supabase.auth.signInWithOtp({ email: MASTER_EMAIL });
    setSending(false);
    if (error) { toast.error(error.message); } else { setCodeSent(true); toast.success('Login code sent to ' + MASTER_EMAIL); }
  };

  const handleVerifyCode = async () => {
    setVerifying(true);
    const { data, error } = await supabase.auth.verifyOtp({ email: MASTER_EMAIL, token: otp, type: 'email' });
    setVerifying(false);
    if (error) { toast.error(error.message); } else if (data.session) { toast.success('Welcome, Master Admin!'); navigate('/master-admin'); }
  };

  if (!showForm) {
    return (
      <button onClick={() => setShowForm(true)} className="mt-2 opacity-30 hover:opacity-80 transition-opacity" aria-label="Master Admin" title="Master Admin">
        <Shield className="w-4 h-4 text-muted-foreground" />
      </button>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 p-4 rounded-xl bg-card border border-border max-w-xs w-full">
      <div className="flex items-center gap-2 mb-3">
        <Shield className="w-4 h-4 text-primary" />
        <span className="text-xs font-bold text-foreground">Master Admin</span>
      </div>
      <div className="space-y-2">
        <Input value={MASTER_EMAIL} readOnly className="text-xs bg-muted" />
        {!codeSent ? (
          <Button size="sm" className="w-full gap-2" onClick={handleSendCode} disabled={sending}>
            {sending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Mail className="w-3 h-3" />} Get Code
          </Button>
        ) : (
          <>
            <Input placeholder="Enter 6-digit code" value={otp} onChange={e => setOtp(e.target.value)} maxLength={6} className="text-xs text-center tracking-widest" />
            <Button size="sm" className="w-full gap-2" onClick={handleVerifyCode} disabled={verifying || otp.length < 6}>
              {verifying ? <Loader2 className="w-3 h-3 animate-spin" /> : <ArrowRight className="w-3 h-3" />} Login
            </Button>
          </>
        )}
      </div>
    </motion.div>
  );
};

const Landing = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent to-primary flex items-center justify-center shadow-md">
              <BookOpen className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-extrabold text-foreground tracking-tight">Navadhyay</span>
          </div>

          {/* Desktop links */}
          <div className="hidden md:flex items-center gap-6">
            <button onClick={() => scrollTo('about')} className="text-sm text-muted-foreground hover:text-foreground transition-colors">About</button>
            <button onClick={() => scrollTo('features')} className="text-sm text-muted-foreground hover:text-foreground transition-colors">Features</button>
            <button onClick={() => scrollTo('contact')} className="text-sm text-muted-foreground hover:text-foreground transition-colors">Contact</button>
            <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-muted transition-colors">
              {theme === 'dark' ? <Sun className="w-4 h-4 text-foreground" /> : <Moon className="w-4 h-4 text-foreground" />}
            </button>
            <Button variant="ghost" size="sm" onClick={() => navigate('/auth')}>Log in</Button>
            <Button size="sm" className="gap-1.5" onClick={() => navigate('/auth')}>
              Get Started <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>

          {/* Mobile hamburger */}
          <div className="flex md:hidden items-center gap-2">
            <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-muted transition-colors">
              {theme === 'dark' ? <Sun className="w-4 h-4 text-foreground" /> : <Moon className="w-4 h-4 text-foreground" />}
            </button>
            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 rounded-lg hover:bg-muted transition-colors">
              {mobileMenuOpen ? <X className="w-5 h-5 text-foreground" /> : <Menu className="w-5 h-5 text-foreground" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              className="md:hidden border-t border-border bg-background overflow-hidden">
              <div className="px-4 py-4 space-y-3">
                <button onClick={() => scrollTo('about')} className="block w-full text-left text-sm text-foreground font-medium py-2">About Us</button>
                <button onClick={() => scrollTo('features')} className="block w-full text-left text-sm text-foreground font-medium py-2">Features</button>
                <button onClick={() => scrollTo('contact')} className="block w-full text-left text-sm text-foreground font-medium py-2">Contact</button>
                <div className="pt-2 space-y-2">
                  <Button variant="outline" className="w-full" onClick={() => { setMobileMenuOpen(false); navigate('/auth'); }}>Log in</Button>
                  <Button className="w-full gap-1.5" onClick={() => { setMobileMenuOpen(false); navigate('/auth'); }}>
                    Get Started <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero */}
      <header className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-accent/10 via-transparent to-primary/10" />
        <motion.div
          aria-hidden
          animate={{ x: [0, 40, 0], y: [0, 20, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-10 -left-40 w-[28rem] h-[28rem] bg-accent/15 rounded-full blur-3xl"
        />
        <motion.div
          aria-hidden
          animate={{ x: [0, -30, 0], y: [0, -20, 0] }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-0 -right-40 w-[32rem] h-[32rem] bg-primary/15 rounded-full blur-3xl"
        />
        <div className="relative max-w-6xl mx-auto px-4 pt-16 pb-20 md:pt-24 md:pb-32">
          <div className="grid md:grid-cols-2 gap-10 items-center">
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 mb-6 rounded-full bg-accent/10 text-accent text-xs font-semibold border border-accent/20">
                <Star className="w-3.5 h-3.5" /> India's Student Super App
              </div>
              <h1 className="text-4xl md:text-[3.25rem] font-extrabold text-foreground leading-[1.15] tracking-tight">
                Find your library,<br />
                your room,<br />
                <span className="bg-gradient-to-r from-accent to-primary bg-clip-text text-transparent">your tribe.</span>
              </h1>
              <p className="mt-5 text-base md:text-lg text-muted-foreground max-w-lg leading-relaxed">
                One app for <span className="font-semibold text-foreground">students</span>, <span className="font-semibold text-foreground">library owners</span> and <span className="font-semibold text-foreground">coaching centers</span> — discover, manage and grow.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Button size="lg" className="text-base px-8 gap-2 shadow-lg shadow-accent/20" onClick={() => navigate('/auth')}>
                  Get Started Free <ArrowRight className="w-4 h-4" />
                </Button>
                <Button size="lg" variant="outline" className="text-base px-8 gap-2" onClick={() => navigate('/auth')}>
                  🛍️ Browse Marketplace
                </Button>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5 text-accent" /> Free forever</span>
                <span className="flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5 text-accent" /> Privacy-first 🔒</span>
                <span className="flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5 text-accent" /> Made in India 🇮🇳</span>
              </div>
            </motion.div>
            <motion.div initial={{ opacity: 0, scale: 0.93 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2, duration: 0.6 }}>
              <div className="relative">
                <div className="absolute -inset-4 bg-gradient-to-br from-accent/20 to-primary/20 rounded-3xl blur-2xl" />
                <img src={heroImg} alt="Students studying in a modern library" width={1280} height={720} className="relative rounded-2xl shadow-2xl border border-border/50" />
              </div>
            </motion.div>
          </div>
        </div>
      </header>

      {/* Trust strip */}
      <section className="max-w-6xl mx-auto px-4 -mt-6 mb-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { emoji: '🇮🇳', label: 'Made in India' },
            { emoji: '🔒', label: 'Privacy-first' },
            { emoji: '📲', label: 'PWA Installable' },
            { emoji: '🎁', label: 'Free forever' },
          ].map((t) => (
            <motion.div
              key={t.label}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-card border border-border text-sm font-medium text-foreground"
            >
              <span className="text-lg">{t.emoji}</span> {t.label}
            </motion.div>
          ))}
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="max-w-6xl mx-auto px-4 py-16">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center max-w-2xl mx-auto">
          <span className="inline-block px-3 py-1 rounded-full bg-accent/10 text-accent text-xs font-semibold mb-4">ABOUT US</span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-foreground mb-4">What is Navadhyay?</h2>
          <p className="text-muted-foreground leading-relaxed">
            Navadhyay is India's first student super app that connects students with libraries, hostels, PGs, coaching centers, and more. 
            For library and coaching owners, it's a powerful management tool with QR attendance, billing, analytics, and member management — all in one place.
          </p>
        </motion.div>
      </section>

      {/* For Students heading */}
      <section id="features" className="max-w-6xl mx-auto px-4 pt-10 pb-4">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center">
          <span className="inline-block px-3 py-1 rounded-full bg-accent/10 text-accent text-xs font-semibold mb-4">FOR STUDENTS</span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-foreground mb-3">Everything you need on campus</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">From finding study spots to earning money — Navadhyay has it all.</p>
        </motion.div>
      </section>

      {/* Student Features Grid */}
      <section className="max-w-6xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {studentFeatures.map(({ icon: Icon, title, desc }, i) => (
            <motion.div key={title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}
              className="group p-6 rounded-2xl bg-card border border-border hover:border-accent/30 hover:shadow-lg hover:shadow-accent/5 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center mb-4 group-hover:bg-accent/20 transition-colors">
                <Icon className="w-6 h-6 text-accent" />
              </div>
              <h3 className="font-bold text-foreground mb-1.5">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Screenshot Showcase — student-first */}
      <section className="max-w-6xl mx-auto px-4 py-12">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-10">
          <span className="inline-block px-3 py-1 rounded-full bg-accent/10 text-accent text-xs font-semibold mb-3">A LOOK INSIDE</span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-foreground mb-2">Built for students, by students 🎓</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">Discover libraries, scan to enter, sell notes — all in one place.</p>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { img: featDiscoverImg, title: 'Discover Libraries Near You', desc: 'Real-time seat availability, ratings & verified listings — find your perfect study spot in seconds.', tint: 'from-purple-500/20 to-accent/10' },
            { img: featQrImg, title: 'Scan QR to Check In', desc: 'No paper, no waiting. Scan once and your attendance is logged. Your study streak grows automatically.', tint: 'from-green-500/20 to-teal-500/10' },
            { img: featMarketImg, title: 'Student Marketplace', desc: 'Sell old notes, find roommates, rent a room or earn through tuition — peer-to-peer, zero commission.', tint: 'from-orange-500/20 to-pink-500/10' },
          ].map((card, i) => (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className={`group relative rounded-3xl overflow-hidden border border-border bg-gradient-to-br ${card.tint} hover:shadow-xl hover:shadow-accent/10 transition-all`}
            >
              <div className="aspect-[4/5] overflow-hidden">
                <img
                  src={card.img}
                  alt={card.title}
                  loading="lazy"
                  width={1024}
                  height={1024}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-5 bg-card/95 backdrop-blur">
                <h3 className="font-bold text-foreground mb-1.5">{card.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{card.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Student Problems */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
            <img src={problemStudentImg} alt="Student struggling to find study space" loading="lazy" width={640} height={640} className="rounded-2xl shadow-lg max-w-xs mx-auto md:max-w-sm" />
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
            <h2 className="text-2xl md:text-3xl font-extrabold text-foreground mb-2">Problems we solve for students</h2>
            <p className="text-muted-foreground mb-6">Finding a study space, hostel, or PG shouldn't be this hard.</p>
            <div className="space-y-5">
              {studentProblems.map(({ problem, solution }) => (
                <div key={problem} className="flex gap-3">
                  <div className="flex-shrink-0 mt-0.5">
                    <div className="w-6 h-6 rounded-full bg-destructive/10 flex items-center justify-center"><XCircle className="w-4 h-4 text-destructive" /></div>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground line-through opacity-50">{problem}</p>
                    <div className="flex items-start gap-2 mt-1">
                      <CheckCircle className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-accent font-semibold">{solution}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Hostel & PG */}
      <section className="bg-muted/30 rounded-3xl mx-4 lg:mx-auto max-w-6xl px-4 py-16 my-4">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
            <img src={hostelPgImg} alt="Hostel and PG accommodation" loading="lazy" width={640} height={640} className="rounded-2xl shadow-lg max-w-xs mx-auto md:max-w-sm" />
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
            <div className="flex gap-2 mb-4">
              <span className="px-3 py-1 rounded-full bg-accent/10 text-accent text-xs font-medium flex items-center gap-1"><Building2 className="w-3 h-3" /> Hostels</span>
              <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium flex items-center gap-1"><Home className="w-3 h-3" /> PG / Rooms</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-foreground mb-3">Find Hostels & PGs Near You</h2>
            <p className="text-muted-foreground mb-5">Relocating for studies? Browse affordable hostels and PG rooms with verified amenities, pricing, and photos.</p>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Compare rent & amenities side by side</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Verified listings with real photos</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Contact owners directly from the app</li>
            </ul>
          </motion.div>
        </div>
      </section>

      {/* For Library Owners */}
      <section className="max-w-6xl mx-auto px-4 pt-20 pb-4">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center">
          <span className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-4">FOR LIBRARY OWNERS</span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-foreground mb-3">Everything to run your library</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">Powerful tools designed specifically for Indian library owners.</p>
        </motion.div>
      </section>

      {/* Admin Features Grid */}
      <section className="max-w-6xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {adminFeatures.map(({ icon: Icon, title, desc }, i) => (
            <motion.div key={title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}
              className="group p-6 rounded-2xl bg-card border border-border hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                <Icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-bold text-foreground mb-1.5">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Admin Problems */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="order-2 md:order-1">
            <h2 className="text-2xl md:text-3xl font-extrabold text-foreground mb-2">Problems we solve for library owners</h2>
            <p className="text-muted-foreground mb-6">Stop using registers and spreadsheets. Go digital.</p>
            <div className="space-y-5">
              {adminProblems.map(({ problem, solution }) => (
                <div key={problem} className="flex gap-3">
                  <div className="flex-shrink-0 mt-0.5">
                    <div className="w-6 h-6 rounded-full bg-destructive/10 flex items-center justify-center"><XCircle className="w-4 h-4 text-destructive" /></div>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground line-through opacity-50">{problem}</p>
                    <div className="flex items-start gap-2 mt-1">
                      <CheckCircle className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-accent font-semibold">{solution}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="order-1 md:order-2">
            <img src={problemAdminImg} alt="Library owner overwhelmed with paper work" loading="lazy" width={640} height={640} className="rounded-2xl shadow-lg max-w-xs mx-auto md:max-w-sm" />
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-muted/30 rounded-3xl mx-4 lg:mx-auto max-w-6xl px-6 py-16 my-4">
        <h2 className="text-2xl md:text-3xl font-extrabold text-center text-foreground mb-12">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { step: '1', title: 'Sign Up', desc: 'Create your account as a student or library admin — takes 30 seconds' },
            { step: '2', title: 'Set Up', desc: 'Students browse & join. Admins add seats, pricing & details' },
            { step: '3', title: 'Grow', desc: 'Students get QR access. Admins track attendance, billing & analytics' },
          ].map(({ step, title, desc }, i) => (
            <motion.div key={step} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
              className="text-center p-6">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-accent to-primary text-primary-foreground flex items-center justify-center text-2xl font-bold mx-auto mb-4 shadow-lg">{step}</div>
              <h3 className="text-lg font-bold text-foreground mb-2">{title}</h3>
              <p className="text-sm text-muted-foreground">{desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Stats */}
      <section className="bg-gradient-to-r from-accent to-primary py-16 my-8 mx-4 lg:mx-auto max-w-6xl rounded-3xl">
        <div className="max-w-4xl mx-auto px-4 grid grid-cols-3 gap-8 text-center">
          {[{ target: 500, suffix: '+', label: 'Students' }, { target: 50, suffix: '+', label: 'Libraries' }, { target: 10000, suffix: '+', label: 'Check-ins' }].map(({ target, suffix, label }) => (
            <div key={label}>
              <p className="text-3xl md:text-4xl font-extrabold text-primary-foreground"><AnimatedCounter target={target} suffix={suffix} /></p>
              <p className="text-primary-foreground/70 text-sm mt-1">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-4 py-20 text-center">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <h2 className="text-3xl md:text-4xl font-extrabold text-foreground mb-4">Ready to simplify your campus life?</h2>
          <p className="text-muted-foreground mb-8 max-w-lg mx-auto">Join hundreds of libraries and thousands of students already on Navadhyay.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button size="lg" className="text-base px-8 gap-2 shadow-lg shadow-accent/20" onClick={() => navigate('/auth')}>
              Start for Free <ArrowRight className="w-4 h-4" />
            </Button>
            <Button size="lg" variant="outline" className="text-base px-8" onClick={() => navigate('/auth')}>🎓 Find Study Spots</Button>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer id="contact" className="border-t border-border">
        <div className="max-w-6xl mx-auto px-4 py-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent to-primary flex items-center justify-center shadow-sm">
                  <BookOpen className="w-4 h-4 text-primary-foreground" />
                </div>
                <span className="font-extrabold text-foreground">Navadhyay</span>
              </div>
              <p className="text-xs text-muted-foreground">Your campus life, simplified.</p>
            </div>
            <div>
              <h4 className="font-semibold text-foreground text-sm mb-3">Product</h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li className="hover:text-foreground cursor-pointer transition-colors" onClick={() => scrollTo('features')}>For Students</li>
                <li className="hover:text-foreground cursor-pointer transition-colors" onClick={() => scrollTo('features')}>For Libraries</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-foreground text-sm mb-3">Company</h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li className="hover:text-foreground cursor-pointer transition-colors" onClick={() => scrollTo('about')}>About Us</li>
                <li className="hover:text-foreground cursor-pointer transition-colors" onClick={() => scrollTo('contact')}>Contact Us</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-foreground text-sm mb-3">Legal</h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li className="hover:text-foreground cursor-pointer transition-colors" onClick={() => navigate('/student/privacy')}>Privacy Policy</li>
                <li className="hover:text-foreground cursor-pointer transition-colors" onClick={() => navigate('/student/privacy')}>Terms of Service</li>
              </ul>
            </div>
          </div>
          {/* Contact info */}
          <div className="border-t border-border mt-8 pt-6">
            <div className="text-center mb-4">
              <p className="text-sm font-semibold text-foreground mb-1">Contact Us</p>
              <p className="text-xs text-muted-foreground">Email: support@navadhyay.com</p>
            </div>
            <div className="flex flex-col items-center gap-4">
              <div className="flex items-center gap-4">
                {[
                  { icon: Instagram, href: '#', label: 'Instagram' },
                  { icon: Twitter, href: '#', label: 'Twitter' },
                  { icon: Youtube, href: '#', label: 'YouTube' },
                  { icon: Linkedin, href: '#', label: 'LinkedIn' },
                ].map(({ icon: Icon, href, label }) => (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                    className="w-9 h-9 rounded-full bg-muted flex items-center justify-center hover:bg-accent/10 hover:text-accent transition-colors text-muted-foreground">
                    <Icon className="w-4 h-4" />
                  </a>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                © {new Date().getFullYear()} Navadhyay. Built with ❤️ in India.
              </p>
              <MasterAdminLogin />
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
