import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';

type Badge = { icon: ReactNode; title: string; sub?: string; className: string };

/** Real photo with floating frosted-glass UI badges (semantic tokens only). */
const OwnerPhotoCard = ({ src, alt, badges = [], className = '', eager = false, aspect = 'aspect-[5/4]' }: {
  src: string; alt: string; badges?: Badge[]; className?: string; eager?: boolean; aspect?: string;
}) => {
  const reduce = useReducedMotion();
  return (
    <div className={`relative ${className}`}>
      <div className={`overflow-hidden rounded-[28px] border border-border/60 shadow-2xl shadow-foreground/10 ${aspect}`}>
        <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} width={1280} height={1024} className="h-full w-full object-cover" />
        <div className="pointer-events-none absolute inset-0 rounded-[28px] bg-gradient-to-t from-foreground/25 via-transparent to-transparent" />
      </div>
      {badges.map((b, i) => (
        <motion.div
          key={b.title}
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 + i * 0.12 }}
          className={`absolute ${b.className}`}
        >
          <motion.div
            animate={reduce ? undefined : { y: [0, -5, 0] }}
            transition={{ duration: 4 + i, repeat: Infinity, ease: 'easeInOut' }}
            className="flex items-center gap-2.5 rounded-2xl border border-background/50 bg-background/75 px-3 py-2.5 shadow-xl backdrop-blur-xl"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent [&_svg]:h-4 [&_svg]:w-4">{b.icon}</span>
            <span className="leading-tight">
              <span className="block text-xs sm:text-sm font-semibold text-foreground">{b.title}</span>
              {b.sub && <span className="block text-[11px] text-muted-foreground">{b.sub}</span>}
            </span>
          </motion.div>
        </motion.div>
      ))}
    </div>
  );
};

export default OwnerPhotoCard;
