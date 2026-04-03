import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { BookOpen, Users, ScanLine, BarChart3, Shield, Zap, Search, Building2, Home, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

const adminFeatures = [
  { icon: Users, title: 'Member Management', desc: 'Track members, subscriptions & attendance effortlessly' },
  { icon: ScanLine, title: 'QR Scanner', desc: 'Instant check-in/check-out with QR code scanning' },
  { icon: BarChart3, title: 'Analytics', desc: 'Revenue insights, peak hours & usage trends' },
  { icon: Shield, title: 'Seat Management', desc: 'Real-time seat availability & assignment' },
  { icon: Zap, title: 'Auto Billing', desc: 'Automated billing based on usage or subscription' },
  { icon: BookOpen, title: 'Multi-Library', desc: 'Manage multiple branches from one dashboard' },
];

const studentFeatures = [
  { icon: Search, title: 'Find Libraries', desc: 'Discover study spaces near you with real-time seat info' },
  { icon: Building2, title: 'Browse Hostels', desc: 'Find affordable hostels with amenities & reviews' },
  { icon: Home, title: 'PG & Rooms', desc: 'Search PGs and rooms tailored for students' },
];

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
        <div className="relative max-w-6xl mx-auto px-4 pt-16 pb-20 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="inline-block px-3 py-1 mb-6 rounded-full bg-accent/10 text-accent text-xs font-medium">
              🚀 Built for Indian Libraries & Study Spaces
            </div>
            <h1 className="text-4xl md:text-6xl font-bold text-foreground leading-tight max-w-4xl mx-auto">
              Students find study spots.<br />
              Libraries <span className="text-accent">grow faster</span>.
            </h1>
            <p className="mt-5 text-lg text-muted-foreground max-w-2xl mx-auto">
              Students discover libraries, hostels & PGs nearby. Library owners manage members, billing & seats — all from one platform.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
              <Button size="lg" className="text-base px-8 gap-2" onClick={() => navigate('/auth')}>
                Get Started Free <ArrowRight className="w-4 h-4" />
              </Button>
              <Button size="lg" variant="outline" className="text-base px-8" onClick={() => navigate('/auth?role=student')}>
                🎓 I'm a Student
              </Button>
            </div>
          </motion.div>
        </div>
      </header>

      {/* Problem / Solution */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 gap-8">
          <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="p-8 rounded-3xl bg-card border border-border">
            <span className="text-3xl mb-4 block">🎓</span>
            <h3 className="text-xl font-bold text-foreground mb-2">For Students</h3>
            <p className="text-muted-foreground mb-4">Finding a good study space, hostel, or PG shouldn't be hard. Search, compare, and register — all in one app.</p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>✅ Real-time seat availability</li>
              <li>✅ Compare pricing & amenities</li>
              <li>✅ One-tap membership registration</li>
            </ul>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="p-8 rounded-3xl bg-card border border-border">
            <span className="text-3xl mb-4 block">📚</span>
            <h3 className="text-xl font-bold text-foreground mb-2">For Library Owners</h3>
            <p className="text-muted-foreground mb-4">Stop using registers and spreadsheets. Go digital with automated billing, QR attendance, and analytics.</p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>✅ QR-based check-in/out</li>
              <li>✅ Auto billing & payment tracking</li>
              <li>✅ Real-time analytics dashboard</li>
            </ul>
          </motion.div>
        </div>
      </section>

      {/* Admin Features */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="text-2xl md:text-3xl font-bold text-center text-foreground mb-12">
          Everything to run your library
        </h2>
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

      {/* Stats */}
      <section className="bg-primary py-16">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-3 gap-8 text-center">
          {[{ num: '500+', label: 'Students' }, { num: '50+', label: 'Libraries' }, { num: '10K+', label: 'Check-ins' }].map(({ num, label }) => (
            <div key={label}>
              <p className="text-3xl md:text-4xl font-bold text-primary-foreground">{num}</p>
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

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} SmartLib. Built with ❤️ in India.
      </footer>
    </div>
  );
};

export default Landing;
