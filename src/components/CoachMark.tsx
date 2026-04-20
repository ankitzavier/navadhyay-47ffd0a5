import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Lightbulb } from 'lucide-react';

interface CoachMarkProps {
  /** Unique id used as localStorage key (`hint_<id>_seen`). */
  id: string;
  /** Body text shown inside the hint bubble. */
  text: string;
  /** Optional title above the text. */
  title?: string;
  /** Position relative to its container. Default: bottom-right. */
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
  /** Delay (ms) before showing. Default: 600ms. */
  delay?: number;
}

/**
 * One-time, contextual hint that auto-shows the first time a screen is visited.
 * Stores its dismissed state per-id in localStorage so it never shows again.
 */
const CoachMark = ({ id, text, title, position = 'bottom-right', delay = 600 }: CoachMarkProps) => {
  const storageKey = `hint_${id}_seen`;
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (localStorage.getItem(storageKey) === '1') return;
    const t = setTimeout(() => setShow(true), delay);
    return () => clearTimeout(t);
  }, [storageKey, delay]);

  const dismiss = () => {
    localStorage.setItem(storageKey, '1');
    setShow(false);
  };

  const posClass = {
    'top-right': 'top-4 right-4',
    'top-left': 'top-4 left-4',
    'bottom-right': 'bottom-24 right-4',
    'bottom-left': 'bottom-24 left-4',
  }[position];

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 280, damping: 22 }}
          className={`fixed z-50 max-w-[260px] ${posClass}`}
          role="dialog"
          aria-label="Tip"
        >
          <div className="rounded-2xl bg-card border border-accent/30 shadow-xl p-3 pr-8">
            <button
              onClick={dismiss}
              aria-label="Dismiss tip"
              className="absolute top-2 right-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <div className="flex items-start gap-2">
              <div className="w-7 h-7 rounded-lg bg-accent/15 flex items-center justify-center shrink-0">
                <Lightbulb className="w-3.5 h-3.5 text-accent" />
              </div>
              <div className="flex-1">
                {title && <p className="text-xs font-semibold text-foreground mb-0.5">{title}</p>}
                <p className="text-[11px] leading-snug text-muted-foreground">{text}</p>
                <button
                  onClick={dismiss}
                  className="mt-2 text-[11px] font-medium text-accent hover:underline"
                >
                  Got it ✓
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CoachMark;
