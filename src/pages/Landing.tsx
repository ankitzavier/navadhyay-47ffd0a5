import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { BookOpen, Users, ScanLine, BarChart3, Shield, Zap, Search, Building2, Home, ArrowRight, CheckCircle, XCircle } from 'lucide-react';
import { motion, useInView } from 'framer-motion';
import { useRef, useState, useEffect } from 'react';
import heroImg from '@/assets/hero-students.jpg';
import problemStudentImg from '@/assets/problem-student.jpg';
import problemAdminImg from '@/assets/problem-admin.jpg';
import hostelPgImg from '@/assets/hostel-pg.jpg';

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

const Landing = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="max-w-6xl mx-auto px-4 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-bold text-foreground">SmartLib</span>
        </div>
        <Button onClick={() => navigate('/auth')} size="sm">Sign In</Button>
      </nav>

      {/* Hero */}
      <header className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/5" />
        <div className="relative max-w-6xl mx-auto px-4 pt-12 pb-16 md:pt-20 md:pb-24">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              <div className="inline-block px-3 py-1 mb-5 rounded-full bg-accent/10 text-accent text-xs font-medium">
                🚀 Built for Indian Libraries & Study Spaces
              </div>
              <h1 className="text-3xl md:text-5xl font-bold text-foreground leading-tight">
                Students find study spots.<br />
                Libraries <span className="text-accent">grow faster</span>.
              </h1>
              <p className="mt-4 text-base md:text-lg text-muted-foreground max-w-lg">
                Students discover libraries, hostels & PGs nearby. Library owners manage members, billing & seats — all from one platform.
              </p>
              <div className="mt-7 flex flex-col sm:flex-row gap-3">
                <Button size="lg" className="text-base px-8 gap-2" onClick={() => navigate('/auth')}>
                  Get Started Free <ArrowRight className="w-4 h-4" />
                </Button>
                <Button size="lg" variant="outline" className="text-base px-8" onClick={() => navigate('/auth?role=student')}>
                  🎓 I'm a Student
                </Button>
              </div>
            </motion.div>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2, duration: 0.5 }}>
              <img src={heroImg} alt="Students studying in a modern library" width={1280} height={720} className="rounded-2xl shadow-2xl" />
            </motion.div>
          </div>
        </div>
      </header>

      {/* Student Problems */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
            <img src={problemStudentImg} alt="Student struggling to find study space" loading="lazy" width={640} height={640} className="rounded-2xl shadow-lg max-w-xs mx-auto md:max-w-sm" />
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
            <span className="text-3xl mb-3 block">🎓</span>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2">Student Problems We Solve</h2>
            <p className="text-muted-foreground mb-6">Finding a study space, hostel, or PG shouldn't be this hard.</p>
            <div className="space-y-4">
              {studentProblems.map(({ problem, solution }) => (
                <div key={problem} className="flex gap-3">
                  <div className="flex-shrink-0 mt-1">
                    <div className="w-6 h-6 rounded-full bg-destructive/10 flex items-center justify-center"><XCircle className="w-4 h-4 text-destructive" /></div>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground line-through opacity-60">{problem}</p>
                    <div className="flex items-start gap-2 mt-1">
                      <CheckCircle className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-accent font-medium">{solution}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Admin Problems */}
      <section className="max-w-6xl mx-auto px-4 py-16 bg-muted/30 rounded-3xl">
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="order-2 md:order-1">
            <span className="text-3xl mb-3 block">📚</span>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2">Library Owner Problems We Solve</h2>
            <p className="text-muted-foreground mb-6">Stop using registers and spreadsheets. Go digital.</p>
            <div className="space-y-4">
              {adminProblems.map(({ problem, solution }) => (
                <div key={problem} className="flex gap-3">
                  <div className="flex-shrink-0 mt-1">
                    <div className="w-6 h-6 rounded-full bg-destructive/10 flex items-center justify-center"><XCircle className="w-4 h-4 text-destructive" /></div>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground line-through opacity-60">{problem}</p>
                    <div className="flex items-start gap-2 mt-1">
                      <CheckCircle className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-accent font-medium">{solution}</p>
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

      {/* Hostel & PG Section */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
            <img src={hostelPgImg} alt="Hostel and PG accommodation for students" loading="lazy" width={640} height={640} className="rounded-2xl shadow-lg max-w-xs mx-auto md:max-w-sm" />
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
            <div className="flex gap-2 mb-4">
              <div className="px-3 py-1 rounded-full bg-accent/10 text-accent text-xs font-medium flex items-center gap-1"><Building2 className="w-3 h-3" /> Hostels</div>
              <div className="px-3 py-1 rounded-full bg-warning/10 text-warning text-xs font-medium flex items-center gap-1"><Home className="w-3 h-3" /> PG / Rooms</div>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">Find Hostels & PGs Near You</h2>
            <p className="text-muted-foreground mb-5">Relocating for studies? Browse affordable hostels and PG rooms with verified amenities, pricing, and photos — all in one place.</p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Compare rent & amenities side by side</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Verified listings with real photos</li>
              <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-accent" /> Contact owners directly from the app</li>
            </ul>
          </motion.div>
        </div>
      </section>

      {/* Admin Features Grid */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="text-2xl md:text-3xl font-bold text-center text-foreground mb-3">Everything to run your library</h2>
        <p className="text-center text-muted-foreground mb-12 max-w-lg mx-auto">Powerful tools designed specifically for Indian library owners</p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {adminFeatures.map(({ icon: Icon, title, desc }, i) => (
            <motion.div key={title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}
              className="p-6 rounded-2xl bg-card border border-border hover:shadow-lg transition-shadow">
              <div className="w-11 h-11 rounded-xl bg-accent/10 flex items-center justify-center mb-4">
                <Icon className="w-5 h-5 text-accent" />
              </div>
              <h3 className="font-semibold text-foreground mb-1">{title}</h3>
              <p className="text-sm text-muted-foreground">{desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="text-2xl md:text-3xl font-bold text-center text-foreground mb-12">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { step: '1', title: 'Sign Up', desc: 'Create your account as a student or library admin in seconds' },
            { step: '2', title: 'Set Up', desc: 'Students browse & join libraries. Admins add seats, pricing & details' },
            { step: '3', title: 'Grow', desc: 'Students get QR access. Admins track attendance, billing & analytics' },
          ].map(({ step, title, desc }, i) => (
            <motion.div key={step} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
              className="text-center p-6">
              <div className="w-14 h-14 rounded-2xl bg-accent text-accent-foreground flex items-center justify-center text-2xl font-bold mx-auto mb-4">{step}</div>
              <h3 className="text-lg font-bold text-foreground mb-2">{title}</h3>
              <p className="text-sm text-muted-foreground">{desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Animated Stats */}
      <section className="bg-primary py-16">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-3 gap-8 text-center">
          {[{ target: 500, suffix: '+', label: 'Students' }, { target: 50, suffix: '+', label: 'Libraries' }, { target: 10000, suffix: '+', label: 'Check-ins' }].map(({ target, suffix, label }) => (
            <div key={label}>
              <p className="text-3xl md:text-4xl font-bold text-primary-foreground"><AnimatedCounter target={target} suffix={suffix} /></p>
              <p className="text-primary-foreground/70 text-sm mt-1">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-4 py-20 text-center">
        <h2 className="text-3xl font-bold text-foreground mb-4">Ready to get started?</h2>
        <p className="text-muted-foreground mb-8 max-w-lg mx-auto">Join hundreds of libraries and thousands of students already using SmartLib.</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button size="lg" className="text-base px-8" onClick={() => navigate('/auth')}>Start Managing Your Library</Button>
          <Button size="lg" variant="outline" className="text-base px-8" onClick={() => navigate('/auth?role=student')}>Find Study Spots</Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="max-w-6xl mx-auto px-4 py-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center"><BookOpen className="w-4 h-4 text-primary-foreground" /></div>
                <span className="font-bold text-foreground">SmartLib</span>
              </div>
              <p className="text-xs text-muted-foreground">Modern library management for India.</p>
            </div>
            <div>
              <h4 className="font-semibold text-foreground text-sm mb-3">Product</h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li>For Students</li><li>For Libraries</li><li>Pricing</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-foreground text-sm mb-3">Support</h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li>Help Center</li><li>FAQs</li><li>Contact Us</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-foreground text-sm mb-3">Legal</h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li>Privacy Policy</li><li>Terms of Service</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border mt-8 pt-6 text-center text-xs text-muted-foreground">
            © {new Date().getFullYear()} SmartLib. Built with ❤️ in India.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
