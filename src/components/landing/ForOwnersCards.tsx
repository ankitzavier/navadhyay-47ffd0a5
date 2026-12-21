import { motion } from 'framer-motion';
import { VecBook, VecBed, VecChalkboard } from '@/components/vectors';
import { Check } from 'lucide-react';

const cards = [
  {
    Icon: VecBook,
    type: 'Library',
    tagline: 'Seats, members, fees, QR — sab ek jagah',
    points: ['Real-time seat map', 'QR attendance', 'Auto fee reminders'],
    gradient: 'from-indigo-500/15 via-indigo-500/5 to-transparent',
    iconColor: 'text-indigo-500',
    border: 'border-indigo-500/30',
  },
  {
    Icon: VecBed,
    type: 'PG / Hostel',
    tagline: 'Rooms, beds, rent — fully managed',
    points: ['Bed-wise occupancy', 'Rent reminders', 'Tenant chat'],
    gradient: 'from-pink-500/15 via-pink-500/5 to-transparent',
    iconColor: 'text-pink-500',
    border: 'border-pink-500/30',
  },
  {
    Icon: VecChalkboard,
    type: 'Coaching',
    tagline: 'Batches, students, attendance tracked',
    points: ['Batch & subject setup', 'Daily attendance', 'Analytics dashboard'],
    gradient: 'from-emerald-500/15 via-emerald-500/5 to-transparent',
    iconColor: 'text-emerald-500',
    border: 'border-emerald-500/30',
  },
];

const ForOwnersCards = () => (
  <section className="max-w-[1400px] mx-auto px-6 md:px-10 py-16 md:py-24">
    <div className="mb-10 md:mb-14 text-center">
      <div className="inline-flex items-center gap-2 text-[0.65rem] uppercase tracking-[0.35em] text-accent">
        <span className="h-px w-8 bg-accent/60" /> For Owners
      </div>
      <h2 className="font-display text-4xl md:text-6xl mt-3 leading-tight">
        Apna business <em className="not-italic text-accent">smartly</em> chalao
      </h2>
      <p className="mt-3 text-muted-foreground text-sm md:text-base max-w-xl mx-auto">
        Library, PG ya Coaching — har type ke liye ek complete dashboard.
      </p>
    </div>

    <div className="grid md:grid-cols-3 gap-5 md:gap-6">
      {cards.map(({ Icon, type, tagline, points, gradient, iconColor, border }, i) => (
        <motion.div
          key={type}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ delay: i * 0.1, duration: 0.6 }}
          whileHover={{ y: -6 }}
          className={`relative overflow-hidden rounded-3xl border-2 ${border} bg-gradient-to-br ${gradient} backdrop-blur-sm p-6 md:p-7 group`}
        >
          <div className={`mb-5 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-background/70 backdrop-blur-sm shadow-soft ${iconColor}`}>
            <Icon size={40} />
          </div>
          <div className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground mb-1">
            For {type} owners
          </div>
          <h3 className="font-display text-2xl md:text-3xl leading-tight mb-2">{type}</h3>
          <p className="text-sm text-muted-foreground mb-5">{tagline}</p>
          <ul className="space-y-2">
            {points.map((p) => (
              <li key={p} className="flex items-center gap-2 text-sm">
                <Check className={`w-4 h-4 ${iconColor}`} strokeWidth={2.5} />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </motion.div>
      ))}
    </div>
  </section>
);

export default ForOwnersCards;
