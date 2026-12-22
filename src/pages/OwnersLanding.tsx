import LandingHeader from '@/components/landing/LandingHeader';
import LandingFaq, { ownerFaqs } from '@/components/landing/LandingFaq';
import { useEffect, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { useAuth } from '@/contexts/AuthContext';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, BarChart3, BadgeCheck, CircleCheck, Instagram, LockKeyhole, MapPin, MessageCircle, QrCode, Video, Youtube } from 'lucide-react';
import OwnerPhotoCard from '@/components/landing/OwnerPhotoCard';
import imgLibrary from '@/assets/owner/owner-library.jpg';
import imgHostel from '@/assets/owner/owner-hostel.jpg';
import imgCoaching from '@/assets/owner/owner-coaching.jpg';
import imgPg from '@/assets/owner/owner-pg.jpg';
import imgOwner from '@/assets/owner/owner-portrait.jpg';
import { Button } from '@/components/ui/button';
import brandLogo from '@/assets/navadhyay-logo.png';

const businessTypes = [
  { kind: 'library' as const, img: imgLibrary, title: 'Study library', body: 'Listings, seats, members aur attendance' },
  { kind: 'coaching' as const, img: imgCoaching, title: 'Coaching centre', body: 'Batches, students aur daily operations' },
  { kind: 'hostel' as const, img: imgHostel, title: 'Hostel', body: 'Rooms, facilities, rent aur enquiries' },
  { kind: 'pg' as const, img: imgPg, title: 'PG', body: 'Local discovery aur private conversations' },
];

const stories = [
  {
    label: 'Local discovery',
    problem: 'Achhi jagah chalate ho, par nearby students ko pata hi nahi chalta.',
    solution: 'Apne business ko photos, location, pricing, timing aur facilities ke saath online lao.',
    detail: 'City, pin code aur local area ke through relevant students aapki listing discover kar sakte hain.',
    img: imgLibrary, badges: [{ icon: <MapPin />, title: 'Nearby students', sub: 'Pin code se discovery', className: '-left-3 top-6' }, { icon: <BadgeCheck />, title: 'Verified listing', className: '-right-3 bottom-8' }],
  },
  {
    label: 'Private enquiries',
    problem: 'Calls aur messages alag-alag jagah aate hain, aur personal number public ho jata hai.',
    solution: 'Student enquiries ko Navadhyay ke private chat mein ek jagah handle karo.',
    detail: 'Public listing par personal contact details dikhaye bina interested students se baat karo.',
    img: imgHostel, badges: [{ icon: <MessageCircle />, title: 'Naya enquiry', sub: 'Private chat mein', className: '-right-3 top-6' }, { icon: <LockKeyhole />, title: 'Phone private', className: '-left-3 bottom-8' }],
  },
  {
    label: 'Daily operations',
    problem: 'Members, seats aur attendance ko registers mein manage karna slow hai.',
    solution: 'Library aur coaching operations ko digital tools ke saath simple rakho.',
    detail: 'Member records, seat status, shifts ya batches aur QR attendance ko ek connected workspace mein manage karo.',
    img: imgCoaching, badges: [{ icon: <QrCode />, title: 'QR attendance', sub: 'Ek scan mein entry', className: '-left-3 top-6' }, { icon: <CircleCheck />, title: 'Seat allotted', className: '-right-3 bottom-8' }],
  },
  {
    label: 'Fees & insights',
    problem: 'Pending fees aur business progress ka clear picture milna mushkil hai.',
    solution: 'Paid, pending aur overdue fees ke saath useful business summaries dekho.',
    detail: 'Billing, expenses aur attendance trends se daily decisions ko zyada organised banao.',
    img: imgPg, badges: [{ icon: <BarChart3 />, title: 'Fees summary', sub: 'Paid · Pending · Overdue', className: '-right-3 top-6' }, { icon: <CircleCheck />, title: 'Fee received', className: '-left-3 bottom-8' }],
  },
];

const steps = [
  { n: '01', title: 'Owner account banao', body: 'Apna business type choose karke basic profile complete karo.' },
  { n: '02', title: 'Details add karo', body: 'Photos, location, timing, price aur facilities clearly daalo.' },
  { n: '03', title: 'Students tak pahuncho', body: 'Listing publish karke private enquiries receive karo.' },
  { n: '04', title: 'Daily work manage karo', body: 'Available tools se members, attendance aur billing sambhalo.' },
];

const rotatingBusinesses = ['Library chalate ho?', 'Coaching chalate ho?', 'Hostel chalate ho?', 'PG chalate ho?'];

const fade = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5, ease: [0.2, 0.8, 0.2, 1] as const },
};

const OwnersLanding = () => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const [businessIndex, setBusinessIndex] = useState(0);
  const { user, role } = useAuth();
  const signup = () => navigate('/auth?role=admin&mode=signup');
  // Signed-in owners go straight to the ₹99 plan checkout; others create an owner account first.
  const startTrial = () => {
    if (user && role === 'admin') return navigate('/admin/subscription');
    localStorage.setItem('navadhyay_start_trial', '1');
    signup();
  };
  const login = () => navigate('/auth?role=admin&mode=login');

  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setInterval(() => setBusinessIndex(current => (current + 1) % rotatingBusinesses.length), 2200);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <LandingHeader audience="owner" />

      <header className="relative overflow-hidden border-b border-border/60">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 pt-12 md:pt-20 pb-16 md:pb-24 grid lg:grid-cols-[1.06fr_0.94fr] items-center gap-6 lg:gap-10">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="relative z-10">
            <div className="inline-flex items-center rounded-full border border-border bg-card/70 px-3 py-1.5 text-xs text-muted-foreground">
              Built for local education and stay businesses in India
            </div>
            <h1 className="mt-6 text-4xl sm:text-5xl md:text-6xl font-bold leading-[1.06] text-balance">
              Apna business online lao. Daily kaam simple banao.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
              Library, coaching, hostel ya PG list karo. Local students tak pahuncho aur enquiries se operations tak ek jagah manage karo.
            </p>
            <div className="mt-6 h-10 flex items-center gap-2 text-lg sm:text-xl font-semibold overflow-hidden" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={rotatingBusinesses[businessIndex]} initial={reduceMotion ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -14 }} transition={{ duration: 0.25 }} className="text-accent">
                  {rotatingBusinesses[businessIndex]}
                </motion.span>
              </AnimatePresence>
              <span>Navadhyay par lao.</span>
            </div>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Button size="lg" className="h-12 px-7 gap-2" onClick={signup}>Register your business <ArrowRight /></Button>
              <Button size="lg" variant="outline" className="h-12 px-7" onClick={login}>Owner login</Button>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.1 }} className="relative mx-auto w-full max-w-lg">
            <div className="absolute inset-12 rounded-full bg-accent/15 blur-3xl" aria-hidden="true" />
            <OwnerPhotoCard src={imgOwner} alt="Library owner managing his business on phone" eager aspect="aspect-[4/5]" className="mx-auto max-w-sm"
              badges={[
                { icon: <MessageCircle />, title: '3 nayi enquiries', sub: 'Aaj', className: '-left-4 sm:-left-10 top-10' },
                { icon: <BarChart3 />, title: '42 seats booked', sub: 'Is mahine', className: '-right-3 sm:-right-8 top-1/2' },
                { icon: <BadgeCheck />, title: 'Verified by Navadhyay', className: 'left-4 -bottom-4' },
              ]} />
          </motion.div>
        </div>
      </header>

      <section id="businesses" className="max-w-6xl mx-auto px-5 sm:px-6 py-16 md:py-20 scroll-mt-20">
        <motion.div {...fade} className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold uppercase text-accent">One owner workspace</p>
          <h2 className="mt-3 text-3xl md:text-4xl font-bold text-balance">Aapka business, aapke way mein.</h2>
          <p className="mt-3 text-muted-foreground">Har business ke liye clear listing aur practical management tools.</p>
        </motion.div>
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-3">
          {businessTypes.map((business, index) => (
            <motion.div key={business.kind} {...fade} transition={{ ...fade.transition, delay: index * 0.05 }} className="group rounded-3xl border border-border bg-card p-2.5 transition-shadow hover:shadow-xl">
              <div className="overflow-hidden rounded-2xl aspect-[4/3]">
                <img src={business.img} alt={business.title} loading="lazy" width={1280} height={1024} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </div>
              <div className="px-2 pb-2">
              <h3 className="mt-3 font-semibold">{business.title}</h3>
              <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">{business.body}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      <section id="solutions" className="border-y border-border/60 bg-card/40 scroll-mt-20">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 md:py-24">
          <motion.div {...fade} className="max-w-2xl">
            <p className="text-xs font-semibold uppercase text-accent">Real owner problems</p>
            <h2 className="mt-3 text-3xl md:text-5xl font-bold text-balance">Register se digital workspace tak.</h2>
            <p className="mt-4 text-muted-foreground text-base md:text-lg">Sirf listing nahi—students tak pahunchne aur roz ka kaam organised rakhne ke liye ek connected place.</p>
          </motion.div>
          <div className="mt-10 md:mt-16 divide-y divide-border/70">
            {stories.map(({ label, problem, solution, detail, img, badges }, index) => (
              <motion.article key={label} {...fade} className="grid lg:grid-cols-2 items-center gap-8 lg:gap-16 py-12 md:py-20 first:pt-4">
                <div className={index % 2 === 1 ? 'lg:order-2' : ''}>
                  <div className="inline-flex items-center rounded-full bg-accent/10 px-3 py-1.5 text-xs font-semibold text-accent">{label}</div>
                  <p className="mt-5 text-sm font-semibold text-muted-foreground">Problem</p>
                  <h3 className="mt-2 text-2xl md:text-4xl font-bold leading-tight text-balance">{problem}</h3>
                  <div className="mt-6 border-l-2 border-accent pl-5">
                    <p className="text-sm font-semibold text-accent">Navadhyay solution</p>
                    <p className="mt-2 text-lg font-semibold leading-relaxed">{solution}</p>
                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{detail}</p>
                  </div>
                </div>
                <motion.div className={`relative mx-auto w-full max-w-md ${index % 2 === 1 ? 'lg:order-1' : ''}`} whileInView={reduceMotion ? undefined : { y: [6, -4, 0] }} viewport={{ once: true }} transition={{ duration: 0.8 }}>
                  <div className="absolute inset-12 rounded-full bg-accent/10 blur-3xl" aria-hidden="true" />
                  <OwnerPhotoCard src={img} alt={label} badges={badges} className="relative w-full" />
                </motion.div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="max-w-6xl mx-auto px-5 sm:px-6 py-16 md:py-24 scroll-mt-20">
        <motion.div {...fade} className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold uppercase text-accent">Simple from day one</p>
          <h2 className="mt-3 text-3xl md:text-4xl font-bold">Register karo. List karo. Manage karo.</h2>
        </motion.div>
        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
          {steps.map((step, index) => (
            <motion.div key={step.n} {...fade} transition={{ ...fade.transition, delay: index * 0.06 }}>
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-accent/10 text-sm font-bold text-accent">{step.n}</span>
              <h3 className="mt-4 font-semibold text-lg">{step.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{step.body}</p>
            </motion.div>
          ))}
        </div>
        <motion.div {...fade} className="mt-14 rounded-lg border border-border bg-card p-5 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="h-11 w-11 shrink-0 rounded-lg bg-success/10 flex items-center justify-center"><LockKeyhole className="w-5 h-5 text-success" /></div>
          <div className="flex-1">
            <h3 className="font-semibold">Contact privacy, built in.</h3>
            <p className="mt-1 text-sm text-muted-foreground">Personal phone number public listing par nahi dikhaya jata. Student conversations Navadhyay ke andar rehti hain.</p>
          </div>
          <div className="flex items-center gap-2 text-sm font-semibold text-success"><CircleCheck className="w-4 h-4" /> Private by design</div>
        </motion.div>
      </section>

      <section id="pricing" className="border-y border-border/60 bg-card/40 scroll-mt-20">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 md:py-24 grid lg:grid-cols-[1fr_0.85fr] items-center gap-10">
          <motion.div {...fade}>
            <p className="text-xs font-semibold uppercase text-accent">Simple owner pricing</p>
            <h2 className="mt-3 text-3xl md:text-5xl font-bold text-balance">Pehle 3 months free. Phir sirf ₹99/month.</h2>
            <p className="mt-4 max-w-xl text-muted-foreground md:text-lg">Basic listing free hai. Owner Plan se analytics, QR attendance aur billing ke premium tools unlock hote hain.</p>
            <div className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
              {['Free business listing', 'Private student enquiries', 'Premium owner tools', 'Cancel access paid period tak'].map((benefit) => (
                <div key={benefit} className="flex items-center gap-2"><CircleCheck className="h-4 w-4 shrink-0 text-success" />{benefit}</div>
              ))}
            </div>
          </motion.div>
          <motion.div {...fade} className="rounded-3xl border border-border bg-card p-6 shadow-soft md:p-8">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-lg font-semibold">Owner Plan</h3>
              <span className="rounded-full bg-success/10 px-3 py-1 text-xs font-semibold text-success">3 months free</span>
            </div>
            <div className="mt-6 flex items-end gap-2"><span className="text-5xl font-bold tracking-tight">₹99</span><span className="pb-1.5 text-muted-foreground">/ month</span></div>
            <p className="mt-3 text-sm text-muted-foreground">Free trial ke baad monthly billing. Ek simple plan, koi higher tier nahi.</p>
            <Button size="lg" className="mt-7 h-12 w-full gap-2" onClick={startTrial}>Start free trial <ArrowRight /></Button>
            <button onClick={() => navigate('/admin/book-meeting')} className="mt-4 w-full text-center text-sm font-medium text-accent hover:underline">Pehle demo book karna hai?</button>
          </motion.div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-5 sm:px-6 pt-16 md:pt-24 pb-10">
        <motion.div {...fade} className="rounded-3xl bg-primary text-primary-foreground px-6 py-14 md:py-20 text-center overflow-hidden relative">
          <div className="absolute inset-x-0 top-0 h-px bg-primary-foreground/30" aria-hidden="true" />
          <h2 className="text-2xl md:text-4xl font-bold">Apne business ka next chapter shuru karo.</h2>
          <p className="mt-3 text-primary-foreground/75">Profile banao, apni jagah list karo aur local students tak pahuncho.</p>
          <Button size="lg" onClick={signup} className="mt-7 h-12 px-8 gap-2 bg-background text-foreground hover:bg-background/90">Register your business <ArrowRight /></Button>
        </motion.div>
      </section>

      <section id="book-meeting" className="max-w-6xl mx-auto px-5 sm:px-6 pb-10 scroll-mt-20">
        <motion.div {...fade} className="rounded-3xl border border-border bg-card p-6 md:p-10 flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0"><Video className="w-7 h-7" /></div>
          <div className="flex-1">
            <h2 className="text-xl md:text-2xl font-bold">Navadhyay team se Google Meet par baat karo</h2>
            <p className="mt-2 text-sm text-muted-foreground">30 minute ki free call — date aur time chuno, details bharo, aur meeting book ho jayegi.</p>
          </div>
          <Button size="lg" className="h-12 px-7 gap-2" onClick={() => navigate('/admin/book-meeting')}>Book a meeting <ArrowRight /></Button>
        </motion.div>
      </section>

      <section className="max-w-6xl mx-auto px-5 sm:px-6 pb-20">
        <motion.div {...fade} className="rounded-lg border border-border bg-card p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <img src={imgLibrary} alt="Students studying in a library" loading="lazy" width={1280} height={1024} className="h-20 w-28 shrink-0 rounded-2xl object-cover" />
          <div className="flex-1">
            <h3 className="font-semibold">Library, PG, hostel ya coaching dhoondh rahe ho?</h3>
            <p className="text-sm text-muted-foreground">Student landing par nearby options aur books marketplace explore karo.</p>
          </div>
          <Button variant="outline" className="gap-2" onClick={() => navigate('/')}>Go to student side <ArrowRight /></Button>
        </motion.div>
      </section>

      <LandingFaq items={ownerFaqs} />
      <footer className="border-t border-border bg-card/40">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-12 md:py-16">
          <div className="grid sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] gap-10">
            <div>
              <div className="flex items-center gap-2.5"><img src={brandLogo} alt="" className="w-9 h-9 rounded-lg" /><span className="font-semibold text-lg">Navadhyay for Owners</span></div>
              <p className="mt-4 text-sm text-muted-foreground leading-relaxed max-w-xs">Library, coaching, hostel aur PG owners ke liye local discovery aur business management.</p>
              <div className="mt-5 flex items-center gap-2">
                {[{ icon: Instagram, label: 'Instagram' }, { icon: Youtube, label: 'YouTube' }, { icon: MessageCircle, label: 'WhatsApp' }].map(({ icon: Icon, label }) => (
                  <Button key={label} variant="outline" size="icon" disabled title={`${label} link coming soon`} aria-label={`${label} — coming soon`}><Icon /></Button>
                ))}
              </div>
            </div>
            <div><h3 className="text-sm font-semibold">Owners</h3><div className="mt-4 space-y-3 text-sm text-muted-foreground"><button onClick={signup} className="block hover:text-foreground">Register business</button><button onClick={login} className="block hover:text-foreground">Owner login</button><a href="#solutions" className="block hover:text-foreground">Solutions</a></div></div>
            <div><h3 className="text-sm font-semibold">Business types</h3><div className="mt-4 space-y-3 text-sm text-muted-foreground"><a href="#businesses" className="block hover:text-foreground">Study library</a><a href="#businesses" className="block hover:text-foreground">Coaching centre</a><a href="#businesses" className="block hover:text-foreground">Hostel &amp; PG</a></div></div>
            <div><h3 className="text-sm font-semibold">Navadhyay</h3><div className="mt-4 space-y-3 text-sm text-muted-foreground"><button onClick={() => navigate('/')} className="block hover:text-foreground">For students</button><button onClick={() => navigate('/privacy')} className="block hover:text-foreground">Privacy &amp; Terms</button><a href="mailto:hello@navadhyay.in" className="block hover:text-foreground">Contact</a></div></div>
          </div>
          <div className="mt-12 pt-6 border-t border-border flex flex-wrap items-center justify-between gap-4 text-xs text-muted-foreground"><span>© {new Date().getFullYear()} Navadhyay. Made for local owners in India.</span><span>Navadhyay — tumhara business, humara saath.</span></div>
        </div>
      </footer>
    </div>
  );
};

export default OwnersLanding;
