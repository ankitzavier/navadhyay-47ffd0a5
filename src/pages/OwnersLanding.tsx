import { Link, useNavigate } from 'react-router-dom';
import { Armchair, BarChart3, MessageCircle, Receipt, Users, Eye, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import brandLogo from '@/assets/navadhyay-logo.png';

const BENEFITS = [
  { icon: Eye, t: 'Zyada students tak pahuncho', d: 'Aapki library, PG ya hostel pin code ke hisaab se nearby students ko dikhegi.' },
  { icon: MessageCircle, t: 'Enquiries seedha chat mein', d: 'Students aapko app mein message karte hain — aapka number private rehta hai.' },
  { icon: Armchair, t: 'Seat & member management', d: 'Seat map, shifts, QR attendance — sab ek jagah.' },
  { icon: Receipt, t: 'Fees aur billing', d: 'Pending, paid aur overdue fees track karo, reminders automatic.' },
  { icon: BarChart3, t: 'Views aur saves dekho', d: 'Har listing kitne students ne dekhi aur save ki — live.' },
  { icon: Users, t: 'Staff ke saath kaam karo', d: 'Team ko invite karo, roles do, kaam baanto.' },
];

const STEPS = ['Free account banao', 'Library / PG / hostel details daalo', 'Photos aur location add karo', 'Listing turant live — enquiries shuru'];

const OwnersLanding = () => {
  const navigate = useNavigate();
  const start = () => navigate('/auth?role=admin&mode=signup');

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold">
          <img src={brandLogo} alt="Navadhyay" className="w-9 h-9 rounded-xl" /> Navadhyay <span className="text-xs font-semibold text-accent">for Owners</span>
        </Link>
        <Button variant="outline" size="sm" onClick={() => navigate('/auth?role=admin&mode=login')}>Login</Button>
      </header>

      <section className="max-w-6xl mx-auto px-5 pt-10 pb-16 md:pt-20">
        <p className="text-sm font-semibold text-accent uppercase tracking-wide">Library, PG aur hostel owners ke liye</p>
        <h1 className="mt-3 text-4xl md:text-6xl font-extrabold leading-tight max-w-3xl">
          Apni library, PG ya hostel list karo — <span className="text-primary">bilkul free.</span>
        </h1>
        <p className="mt-5 text-lg text-muted-foreground max-w-2xl">
          Listing post karo, details update karo, seats aur fees manage karo — ek hi dashboard se. Aapke area ke students aapko turant dhoondh payenge.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" onClick={start} className="h-12 px-6">Start listing <ArrowRight className="w-4 h-4 ml-1" /></Button>
          <Button size="lg" variant="outline" className="h-12" onClick={() => navigate('/')}>I'm a student</Button>
        </div>
      </section>

      <section className="bg-muted/40 border-y border-border">
        <div className="max-w-6xl mx-auto px-5 py-14">
          <h2 className="text-2xl md:text-3xl font-bold">Aapko kya milega</h2>
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {BENEFITS.map(({ icon: Icon, t, d }) => (
              <div key={t} className="bg-card border border-border rounded-xl p-5">
                <Icon className="w-6 h-6 text-primary" />
                <h3 className="mt-3 font-semibold">{t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-5 py-14">
        <h2 className="text-2xl md:text-3xl font-bold">4 steps mein shuru karo</h2>
        <ol className="mt-8 grid md:grid-cols-4 gap-4">
          {STEPS.map((s, i) => (
            <li key={s} className="border border-border rounded-xl p-5">
              <span className="text-3xl font-extrabold text-primary">{i + 1}</span>
              <p className="mt-2 font-medium">{s}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 rounded-2xl bg-primary text-primary-foreground p-8 md:flex items-center justify-between gap-6">
          <div>
            <h3 className="text-2xl font-bold">Aaj hi apni listing live karo</h3>
            <ul className="mt-3 space-y-1 text-sm opacity-90">
              {['No setup fee', 'Number private rehta hai', 'Kabhi bhi pause ya edit karo'].map((x) => (
                <li key={x} className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4" />{x}</li>
              ))}
            </ul>
          </div>
          <Button size="lg" variant="secondary" className="mt-6 md:mt-0 h-12" onClick={start}>Start listing</Button>
        </div>
      </section>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        <Link to="/privacy" className="hover:text-foreground">Privacy & Terms</Link> · <Link to="/" className="hover:text-foreground">For students</Link>
      </footer>
    </div>
  );
};

export default OwnersLanding;
