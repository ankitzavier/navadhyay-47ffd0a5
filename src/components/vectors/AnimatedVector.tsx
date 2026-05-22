import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  size?: number;
  className?: string;
}

/**
 * Wrapper for inline animated SVG vectors.
 * Children should be motion.* svg elements using currentColor.
 * Renders at full opacity by default so icons are always visible even
 * if motion animations are interrupted by route transitions.
 */
export const AnimatedVector = ({ children, size = 28, className }: Props) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    className={className}
    style={{ overflow: 'visible' }}
  >
    {children}
  </svg>
);

// Path draws from 0 -> 1 but immediately settles to 1 if motion is skipped.
export const drawTransition = (delay = 0) => ({
  pathLength: { duration: 0.9, ease: 'easeOut' as const, delay },
  opacity: { duration: 0.25, delay },
});

// Re-export motion for convenience inside vector files.
export { motion };
