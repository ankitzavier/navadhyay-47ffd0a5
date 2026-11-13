import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import realLibrary from '@/assets/landing/real-library.jpg';
import realPg from '@/assets/landing/real-pg.jpg';
import realBooks from '@/assets/landing/real-books.jpg';
import heroStudents from '@/assets/hero-students.jpg';
import ownerLibrary from '@/assets/owner/owner-library.jpg';
import ownerHostel from '@/assets/owner/owner-hostel.jpg';
import ownerCoaching from '@/assets/owner/owner-coaching.jpg';
import ownerPg from '@/assets/owner/owner-pg.jpg';
import ownerPortrait from '@/assets/owner/owner-portrait.jpg';

type Slide = { img: string; title: string; body: string };

const studentSlides: Slide[] = [
  { img: realLibrary, title: 'Shaant library, paas mein', body: 'Apne pin code ki best study libraries dhoondo.' },
  { img: realPg, title: 'Safe PG aur hostel', body: 'Rent aur facilities compare karo, chat se poochho.' },
  { img: realBooks, title: 'Books becho aur kharido', body: 'Seniors se sasti books, apni books se kamai.' },
  { img: heroStudents, title: 'Ek app, poori student life', body: 'Padhai, rehna aur books — sab ek jagah.' },
];

const ownerSlides: Slide[] = [
  { img: ownerLibrary, title: 'Apni library ko online laao', body: 'Seats, members aur attendance ek jagah manage karo.' },
  { img: ownerHostel, title: 'Hostel ke liye sahi students', body: 'Nearby students tak seedha pahuncho.' },
  { img: ownerCoaching, title: 'Coaching batches bharo', body: 'Enquiries private chat mein, bina number share kiye.' },
  { img: ownerPg, title: 'PG listing minutes mein', body: 'Photos, rent aur facilities daalo, live karo.' },
  { img: ownerPortrait, title: 'Aapka business, aapke control mein', body: 'Billing, renewals aur reports ek dashboard par.' },
];

export default function AuthSlideshow({ role }: { role: 'admin' | 'student' | null }) {
  const slides = role === 'admin' ? ownerSlides : studentSlides;
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();

  useEffect(() => { setI(0); }, [role]);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % slides.length), 3000);
    return () => clearInterval(t);
  }, [slides.length]);

  const s = slides[i];
  return (
    <div className="relative h-full w-full overflow-hidden rounded-3xl bg-muted">
      <AnimatePresence mode="sync">
        <motion.img
          key={s.img}
          src={s.img}
          alt={s.title}
          className="absolute inset-0 h-full w-full object-cover"
          initial={{ opacity: 0, scale: reduce ? 1 : 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-t from-foreground/70 via-foreground/10 to-transparent dark:from-background/80" />
      <div className="absolute inset-x-0 bottom-0 p-8 text-background dark:text-foreground">
        <AnimatePresence mode="wait">
          <motion.div key={s.title} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.4 }}>
            <p className="text-xs font-semibold uppercase tracking-wide opacity-80">{role === 'admin' ? 'For owners' : 'For students'}</p>
            <h2 className="mt-2 text-3xl font-bold leading-tight">{s.title}</h2>
            <p className="mt-2 text-sm opacity-90 max-w-sm">{s.body}</p>
          </motion.div>
        </AnimatePresence>
        <div className="mt-6 flex gap-2">
          {slides.map((_, idx) => (
            <button key={idx} type="button" aria-label={`Slide ${idx + 1}`} onClick={() => setI(idx)}
              className={`h-1.5 rounded-full transition-all ${idx === i ? 'w-8 bg-background dark:bg-foreground' : 'w-3 bg-background/50 dark:bg-foreground/40'}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
