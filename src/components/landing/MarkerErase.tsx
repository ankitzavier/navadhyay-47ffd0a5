import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

type Props = {
  children: React.ReactNode;
  /** 'ltr' = strip wipes off left→right (reveals word). 'rtl' = right→left. */
  direction?: 'ltr' | 'rtl';
  /** Strip color (CSS color). Defaults to accent. */
  color?: string;
  /** Loop the erase animation. Default true. */
  loop?: boolean;
  /** Delay before first run (s). */
  delay?: number;
  className?: string;
};

/**
 * Wraps a word/phrase and paints a hand-drawn highlighter strip over it.
 * The strip then "erases" (pathLength 1 → 0) to reveal the text underneath.
 */
const MarkerErase = ({
  children,
  direction = 'ltr',
  color = 'hsl(var(--accent))',
  loop = true,
  delay = 0.4,
  className = '',
}: Props) => {
  const ref = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    if (!ref.current) return;
    const measure = () => {
      const r = ref.current!.getBoundingClientRect();
      setSize({ w: r.width, h: r.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [children]);

  // Hand-drawn strip path — slight wave, covers most of the text height
  const w = size.w || 100;
  const h = size.h || 40;
  const y = h * 0.62;
  const amp = h * 0.18;
  const path = `M 4 ${y} Q ${w * 0.25} ${y - amp}, ${w * 0.5} ${y} T ${w - 4} ${y - amp * 0.4}`;

  return (
    <span ref={ref} className={`relative inline-block ${className}`}>
      {/* Word — fades in subtly as strip clears */}
      <motion.span
        className="relative z-10"
        initial={{ opacity: 0.55 }}
        animate={{ opacity: [0.55, 1, 1, 0.55] }}
        transition={{
          duration: 6,
          times: [0, 0.35, 0.85, 1],
          repeat: loop ? Infinity : 0,
          delay,
          ease: 'easeInOut',
        }}
      >
        {children}
      </motion.span>

      {/* Highlighter strip — pathLength 1→0 to "erase" */}
      {size.w > 0 && (
        <svg
          className="absolute inset-0 pointer-events-none z-20 overflow-visible"
          width={w}
          height={h}
          viewBox={`0 0 ${w} ${h}`}
          style={{ transform: direction === 'rtl' ? 'scaleX(-1)' : undefined }}
        >
          <motion.path
            d={path}
            stroke={color}
            strokeWidth={Math.max(h * 0.55, 14)}
            strokeLinecap="round"
            fill="none"
            opacity={0.85}
            initial={{ pathLength: 1, pathOffset: 0 }}
            animate={{ pathLength: [1, 1, 0, 0, 1], pathOffset: [0, 0, 0, 0, 0] }}
            transition={{
              duration: 6,
              times: [0, 0.18, 0.45, 0.92, 1],
              repeat: loop ? Infinity : 0,
              delay,
              ease: 'easeInOut',
            }}
          />
        </svg>
      )}
    </span>
  );
};

export default MarkerErase;
