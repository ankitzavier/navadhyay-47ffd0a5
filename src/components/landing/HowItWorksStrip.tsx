import { motion } from 'framer-motion';
import {
  VecHouse, VecSeat, VecScan, VecChart, VecRupee,
} from '@/components/vectors';
import { AnimatedVector, drawTransition } from '@/components/vectors/AnimatedVector';

/* Mini search vector */
const VecSearch = ({ size = 36, className }: { size?: number; className?: string }) => (
  <AnimatedVector size={size} className={className}>
    <motion.circle
      cx="20" cy="20" r="11"
      stroke="currentColor" strokeWidth={2.4} fill="none" strokeLinecap="round"
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition()}
    />
    <motion.path
      d="M28 28l10 10"
      stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" fill="none"
      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={drawTransition(0.3)}
    />
  </AnimatedVector>
);

const steps = [
  { Icon: VecSearch, title: 'Discover',    sub: 'Library, PG, hostel, coaching paas',         tint: 'from-indigo-500/20 to-indigo-500/5',   color: 'text-indigo-500' },
  { Icon: VecHouse,  title: 'Marketplace', sub: 'Books, notes, kits — buy & sell',            tint: 'from-pink-500/20 to-pink-500/5',       color: 'text-pink-500' },
  { Icon: VecSeat,   title: 'Book / Join', sub: 'Seats, membership, batches',                 tint: 'from-emerald-500/20 to-emerald-500/5', color: 'text-emerald-500' },
  { Icon: VecScan,   title: 'QR Attend',   sub: 'Daily scan & auto tracking',                 tint: 'from-amber-500/20 to-amber-500/5',     color: 'text-amber-500' },
  { Icon: VecChart,  title: 'Study Tools', sub: 'Timer, tracker, notes, AI',                  tint: 'from-sky-500/20 to-sky-500/5',         color: 'text-sky-500' },
  { Icon: VecRupee,  title: 'Earn',        sub: 'Sell notes + verified earning apps',         tint: 'from-violet-500/20 to-violet-500/5',   color: 'text-violet-500' },
];

const HowItWorksStrip = () => (
  <section className="bg-gradient-to-b from-background to-secondary/30 border-y border-border/60">
    <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-16 md:py-24">
      <div className="mb-12 text-center">
        <div className="inline-flex items-center gap-2 text-[0.65rem] uppercase tracking-[0.35em] text-accent">
          <span className="h-px w-8 bg-accent/60" /> One app, every need
        </div>
        <h2 className="font-display text-4xl md:text-6xl mt-3 leading-tight">
          Everything Navadhyay <em className="not-italic text-accent">does for you</em>
        </h2>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
        {steps.map(({ Icon, title, sub, tint, color }, i) => (
          <motion.div
            key={title}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ delay: i * 0.08, duration: 0.5 }}
            className={`relative rounded-2xl border border-border bg-gradient-to-br ${tint} p-4 md:p-5 hover:shadow-luxe transition-shadow`}
          >
            <div className={`mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-background/70 backdrop-blur-sm ${color}`}>
              <Icon size={28} />
            </div>
            <div className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-1">
              Step {i + 1}
            </div>
            <div className="font-semibold text-sm md:text-base leading-tight">{title}</div>
            <div className="text-[11px] md:text-xs text-muted-foreground mt-1 leading-snug">{sub}</div>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

export default HowItWorksStrip;
