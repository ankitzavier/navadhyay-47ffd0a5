import { motion } from 'framer-motion';
import {
  VecBell, VecCalendar, VecTrend, VecBatch, VecCap, VecKey,
} from '@/components/vectors';

const tiles = [
  { Icon: VecBell, title: 'Real-time alerts', sub: 'Instant notifications', color: 'text-rose-500', bg: 'bg-rose-500/10' },
  { Icon: VecCalendar, title: 'Smart calendar', sub: 'Attendance tracking', color: 'text-amber-500', bg: 'bg-amber-500/10' },
  { Icon: VecTrend, title: 'Growth analytics', sub: 'Revenue & retention', color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  { Icon: VecBatch, title: 'Community chat', sub: 'Internal & private', color: 'text-sky-500', bg: 'bg-sky-500/10' },
  { Icon: VecCap, title: 'Study tools', sub: 'Pomodoro + AI tutor', color: 'text-violet-500', bg: 'bg-violet-500/10' },
  { Icon: VecKey, title: 'Privacy first', sub: 'No numbers exposed', color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
];

const FeatureTilesGrid = () => (
  <section className="bg-secondary/30 border-y border-border/60">
    <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-16 md:py-24">
      <div className="mb-10 md:mb-14 text-center">
        <div className="inline-flex items-center gap-2 text-[0.65rem] uppercase tracking-[0.35em] text-accent">
          <span className="h-px w-8 bg-accent/60" /> Features
        </div>
        <h2 className="font-display text-4xl md:text-6xl mt-3 leading-tight">
          Everything you need, <em className="not-italic text-accent">nothing extra</em>
        </h2>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-5">
        {tiles.map(({ Icon, title, sub, color, bg }, i) => (
          <motion.div
            key={title}
            initial={{ opacity: 0, scale: 0.94 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ delay: i * 0.06, duration: 0.4 }}
            whileHover={{ y: -4, scale: 1.02 }}
            className="rounded-2xl border border-border bg-card p-4 md:p-5 hover:shadow-luxe transition-all"
          >
            <div className={`mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl ${bg} ${color}`}>
              <Icon size={28} />
            </div>
            <div className="font-semibold text-sm md:text-base">{title}</div>
            <div className="text-[11px] md:text-xs text-muted-foreground mt-0.5">{sub}</div>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

export default FeatureTilesGrid;
