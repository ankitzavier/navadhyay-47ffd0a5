import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { BookOpen, Users, ScanLine, BarChart3, Shield, Zap } from 'lucide-react';

const features = [
  { icon: Users, title: 'Member Management', desc: 'Track members, subscriptions & attendance effortlessly' },
  { icon: ScanLine, title: 'QR Scanner', desc: 'Instant check-in/check-out with QR code scanning' },
  { icon: BarChart3, title: 'Analytics', desc: 'Revenue insights, peak hours & usage trends' },
  { icon: Shield, title: 'Seat Management', desc: 'Real-time seat availability & assignment' },
  { icon: Zap, title: 'Auto Billing', desc: 'Automated billing based on usage or subscription' },
  { icon: BookOpen, title: 'Multi-Library', desc: 'Manage multiple branches from one dashboard' },
];

const Landing = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <header className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/5" />
        <nav className="relative max-w-6xl mx-auto px-4 py-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground">SmartLib</span>
          </div>
          <Button onClick={() => navigate('/auth')} size="sm">
            Sign In
          </Button>
        </nav>

        <div className="relative max-w-6xl mx-auto px-4 pt-16 pb-24 text-center">
          <div className="inline-block px-3 py-1 mb-6 rounded-full bg-accent/10 text-accent text-xs font-medium">
            🚀 Built for Indian Libraries & Study Spaces
          </div>
          <h1 className="text-4xl md:text-6xl font-bold text-foreground leading-tight max-w-3xl mx-auto">
            Smart Library Management,{' '}
            <span className="text-accent">Simplified</span>
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-xl mx-auto">
            Manage members, track attendance, handle billing & monitor seats — all from your phone.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Button size="lg" className="text-base px-8" onClick={() => navigate('/auth')}>
              Get Started — It's Free
            </Button>
            <Button size="lg" variant="outline" className="text-base px-8" onClick={() => navigate('/auth?role=student')}>
              I'm a Student
            </Button>
          </div>
        </div>
      </header>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <h2 className="text-2xl md:text-3xl font-bold text-center text-foreground mb-12">
          Everything you need to run your library
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="p-6 rounded-2xl bg-card border border-border hover:shadow-lg transition-shadow">
              <div className="w-11 h-11 rounded-xl bg-accent/10 flex items-center justify-center mb-4">
                <Icon className="w-5 h-5 text-accent" />
              </div>
              <h3 className="font-semibold text-foreground mb-1">{title}</h3>
              <p className="text-sm text-muted-foreground">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} SmartLib. Built with ❤️ in India.
      </footer>
    </div>
  );
};

export default Landing;
