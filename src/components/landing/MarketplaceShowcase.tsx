import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Calculator, GraduationCap, MapPin, MessageCircle, NotebookPen, ShieldCheck, Tag, Search } from 'lucide-react';
import { useNavigate } from '@/lib/router-compat';
import MarketplaceBookCards from './MarketplaceBookCards';
import realBooks from '@/assets/landing/real-books.jpg';

const categories = [
  { icon: BookOpen, label: 'NCERT & school', q: 'ncert' },
  { icon: GraduationCap, label: 'Competitive exams', q: 'upsc' },
  { icon: NotebookPen, label: 'Handwritten notes', q: 'notes' },
  { icon: Calculator, label: 'Stationery & kits', q: 'stationery' },
];

const perks = [
  { icon: MapPin, title: 'Apne pin code ke paas', body: 'Pass ke students se lo — courier ka jhanjhat nahi.' },
  { icon: MessageCircle, title: 'Private chat', body: 'Number share kiye bina seller se baat karo.' },
  { icon: ShieldCheck, title: 'Free listing', body: 'Photo aur price daalo, listing 1 minute mein live.' },
];

const fade = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5, ease: [0.2, 0.8, 0.2, 1] as const },
};

export default function MarketplaceShowcase() {
  const navigate = useNavigate();
  const browse = (q = 'books') => navigate(`/student/explore?q=${encodeURIComponent(q)}`);
  const sell = () => navigate('/auth?role=student&mode=signup');

  return (
    <section id="buy-sell" className="max-w-6xl mx-auto px-5 sm:px-6 py-16 md:py-24 scroll-mt-20">
      <motion.div {...fade} className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
        <div className="grid lg:grid-cols-[1.1fr_0.9fr]">
          <div className="p-6 sm:p-10 lg:p-12">
            <p className="text-xs font-semibold uppercase text-accent">Buy &amp; Sell marketplace</p>
            <h2 className="mt-3 text-3xl md:text-5xl font-bold leading-tight text-balance">
              Purani books, sasti keemat. Apni books, extra kamai.
            </h2>
            <p className="mt-4 text-muted-foreground md:text-lg">
              Books, notes aur study kits seedha nearby students se — bina login ke browse karo.
            </p>

            <button
              type="button"
              onClick={() => browse()}
              className="mt-7 w-full flex items-center gap-3 h-12 rounded-full border border-border bg-background px-5 text-left text-sm text-muted-foreground hover:border-accent/50 transition-colors"
            >
              <Search className="w-4 h-4" /> Book ka naam, exam ya subject search karo…
            </button>

            <div className="mt-4 flex flex-wrap gap-2">
              {categories.map(({ icon: Icon, label, q }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => browse(q)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-2 text-sm hover:border-accent/50 hover:text-accent transition-colors"
                >
                  <Icon className="w-4 h-4" /> {label}
                </button>
              ))}
            </div>

            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => browse()}
                className="inline-flex items-center justify-center gap-2 h-12 px-7 rounded-full bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
              >
                Browse marketplace <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={sell}
                className="inline-flex items-center justify-center gap-2 h-12 px-7 rounded-full border border-border bg-background font-semibold text-sm hover:border-foreground/40 transition-colors"
              >
                <Tag className="w-4 h-4" /> Sell free mein list karo
              </button>
            </div>
          </div>

          <div className="relative min-h-[280px] lg:min-h-full">
            <img src={realBooks} alt="Students ki purani books aur notes" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-card/90 via-card/10 to-transparent lg:bg-gradient-to-r lg:from-card lg:via-card/10" />
            <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-border bg-background/85 backdrop-blur-xl p-4">
              <p className="text-xs font-semibold text-accent">Kaise kaam karta hai</p>
              <p className="mt-1 text-sm font-semibold">Dhoondo → Chat karo → Mil ke lo</p>
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 border-t border-border">
          {perks.map(({ icon: Icon, title, body }) => (
            <div key={title} className="flex gap-3 p-5 sm:p-6 border-b sm:border-b-0 sm:border-r last:border-0 border-border">
              <div className="h-10 w-10 shrink-0 rounded-xl bg-accent/10 flex items-center justify-center"><Icon className="w-5 h-5 text-accent" /></div>
              <div>
                <h3 className="font-semibold text-sm">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
      <MarketplaceBookCards />
    </section>
  );
}
