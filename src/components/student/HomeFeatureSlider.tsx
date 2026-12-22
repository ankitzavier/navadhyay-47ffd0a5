import { useEffect, useRef, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { ArrowRight } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import { StudentChoiceScene, StudentCategoryScene } from '@/components/landing/StudentCategoryScenes';
import HomeVectorScene from '@/components/student/HomeVectorScene';

type Slide = { eyebrow: string; title: string; cta: string; path: string; art: React.ReactNode };

const slides: Slide[] = [
  { eyebrow: 'Library', title: 'Paas ki shant library dhoondhein', cta: 'Find library', path: '/student/explore?type=library', art: <StudentChoiceScene /> },
  { eyebrow: 'Coaching', title: 'Aapke exam ke liye sahi coaching', cta: 'Find coaching', path: '/student/explore?type=library&q=coaching', art: <StudentCategoryScene kind="coaching" /> },
  { eyebrow: 'Sell books', title: 'Purani books becho, paise kamao', cta: 'Sell a book', path: '/student/create-listing?type=notes_books', art: <StudentCategoryScene kind="books" /> },
  { eyebrow: 'Earn', title: 'Padhai ke saath thodi kamai', cta: 'Start earning', path: '/student/earn', art: <div className="flex h-full items-center justify-center"><HomeVectorScene kind="earn" className="h-28 w-28" /></div> },
];

/** Swipeable feature slides that auto-advance every 5 seconds. */
export default function HomeFeatureSlider() {
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const goTo = (i: number) => {
    const el = ref.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
  };

  useEffect(() => {
    if (paused || reduce) return;
    const t = window.setInterval(() => goTo((index + 1) % slides.length), 5000);
    return () => window.clearInterval(t);
  }, [index, paused, reduce]);

  const onScroll = () => {
    const el = ref.current;
    if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <section aria-label="Features" className="space-y-2"
      onPointerDown={() => setPaused(true)} onPointerUp={() => setTimeout(() => setPaused(false), 4000)}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div ref={ref} onScroll={onScroll} className="flex snap-x snap-mandatory overflow-x-auto rounded-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {slides.map((s, i) => (
          <div key={s.eyebrow} aria-hidden={i !== index} className="w-full shrink-0 snap-center">
            <div className="flex h-40 items-center gap-2 overflow-hidden rounded-2xl border border-border/60 bg-card p-4 shadow-xs">
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-semibold uppercase text-accent">{s.eyebrow}</p>
                <p className="mt-1 text-[18px] font-semibold leading-snug">{s.title}</p>
                <button type="button" tabIndex={i === index ? 0 : -1} onClick={() => navigate(s.path)}
                  className="mt-3 inline-flex h-9 items-center gap-1 rounded-full bg-success px-4 text-[14px] font-semibold text-success-foreground active:scale-95 transition-transform">
                  {s.cta}<ArrowRight className="h-4 w-4" />
                </button>
              </div>
              <div className="h-32 w-36 shrink-0 overflow-hidden rounded-xl bg-accent/5 sm:w-48 [&_svg]:h-full [&_svg]:w-full">{s.art}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="flex justify-center gap-1.5">
        {slides.map((s, i) => (
          <button key={s.eyebrow} type="button" aria-label={`Show ${s.eyebrow}`} onClick={() => goTo(i)}
            className={`h-1.5 rounded-full transition-all ${i === index ? 'w-5 bg-accent' : 'w-1.5 bg-border'}`} />
        ))}
      </div>
    </section>
  );
}
