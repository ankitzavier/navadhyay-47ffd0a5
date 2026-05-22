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
 */
export const AnimatedVector = ({ children, size = 28, className }: Props) => (
  <motion.svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    initial={{ opacity: 0, scale: 0.85 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ duration: 0.45, ease: 'easeOut' }}
    className={className}
  >
    {children}
  </motion.svg>
);

export const drawTransition = (delay = 0) => ({
  pathLength: { duration: 1.1, ease: 'easeOut' as const, delay },
  opacity: { duration: 0.3, delay },
});
