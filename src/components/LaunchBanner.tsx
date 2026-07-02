import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Rocket, X, MessageSquareHeart, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

const STORAGE_KEY = 'navadhyay-launch-banner-v2';

const LaunchBanner = () => {
  const [visible, setVisible] = useState(false);
  const navigate = useNavigate();
  const { user, role } = useAuth();

  useEffect(() => {
    const dismissed = typeof window !== 'undefined' && localStorage.getItem(STORAGE_KEY) === '1';
    if (!dismissed) {
      // Small delay so the modal doesn't fight with initial page paint
      const t = setTimeout(() => setVisible(true), 400);
      return () => clearTimeout(t);
    }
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
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm"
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
            className="relative w-full max-w-sm rounded-2xl bg-background border border-border shadow-2xl p-6 text-center"
          >
            <button
              onClick={dismiss}
              className="absolute top-3 right-3 p-1.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="mx-auto w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-4">
              <Rocket className="w-7 h-7" />
            </div>

            <h2 id="launch-title" className="text-xl font-bold text-foreground">
              Navadhyay launches 30 June
            </h2>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              Facing an issue? Share your feedback — thanks for supporting us 💙
            </p>

            <div className="mt-6 flex flex-col-reverse sm:flex-row gap-2">
              <button
                onClick={goFeedback}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-11 rounded-xl border border-border bg-background text-sm font-semibold text-foreground hover:bg-muted transition"
              >
                <MessageSquareHeart className="w-4 h-4" />
                Give Feedback
              </button>
              <button
                onClick={dismiss}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-11 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition"
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default LaunchBanner;
