import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Rocket, X, ArrowRight } from 'lucide-react';
import { useLocation, useNavigate } from '@/lib/router-compat';
import { useAuth } from '@/contexts/AuthContext';

const STORAGE_KEY = 'navadhyay-launch-banner-v3';

/** Single-step launch popup — one message, one primary action. */
const LaunchBanner = () => {
  const [visible, setVisible] = useState(false);
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const { pathname } = useLocation();
  const allowed = pathname === '/' || pathname === '/admin' || pathname === '/owners';

  useEffect(() => {
    const dismissed = typeof window !== 'undefined' && localStorage.getItem(STORAGE_KEY) === '1';
    if (!dismissed) {
      const t = setTimeout(() => setVisible(true), 400);
      return () => clearTimeout(t);
    }
    return undefined;
  }, []);

  const dismiss = () => {
    setVisible(false);
    try { localStorage.setItem(STORAGE_KEY, '1'); } catch {}
  };

  const goFeedback = () => {
    if (user && role === 'student') navigate('/student/feedback');
    else if (user && role === 'admin') navigate('/admin/feedback');
    else navigate('/auth');
    dismiss();
  };

  return (
    <AnimatePresence>
      {visible && allowed && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-foreground/40 backdrop-blur-xs"
          onClick={dismiss}
          role="dialog"
          aria-modal="true"
          aria-labelledby="launch-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm overflow-hidden rounded-2xl bg-card border border-border shadow-2xl"
          >
            {/* Gradient header strip */}
            <div className="relative h-24 bg-gradient-indigo">
              <button
                onClick={dismiss}
                className="absolute top-3 right-3 p-1.5 rounded-full text-accent-foreground/80 hover:text-accent-foreground hover:bg-background/20 transition"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 w-14 h-14 rounded-2xl bg-card border border-border shadow-soft flex items-center justify-center text-accent">
                <Rocket className="w-7 h-7" />
              </div>
            </div>

            <div className="px-6 pt-11 pb-6 text-center">
              <h2 id="launch-title" className="text-xl font-bold text-foreground">
                Navadhyay is live — 30 June
              </h2>
              <p className="mt-1.5 text-sm font-medium text-accent">
                Tumhara safar, humara saath
              </p>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                Library, PG, hostel dhoondo India mein kahin bhi — books becho, notes share karo, paisa kamao.
              </p>

              <button
                onClick={dismiss}
                className="mt-6 w-full inline-flex items-center justify-center gap-1.5 h-12 rounded-xl bg-gradient-indigo text-accent-foreground text-sm font-semibold hover:opacity-90 transition"
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={goFeedback}
                className="mt-3 text-xs font-medium text-muted-foreground hover:text-foreground transition"
              >
                Facing an issue? Give feedback 💙
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default LaunchBanner;
