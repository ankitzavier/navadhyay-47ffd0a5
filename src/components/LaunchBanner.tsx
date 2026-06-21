import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Rocket, X, MessageSquareHeart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

const STORAGE_KEY = 'navadhyay-launch-banner-v2';

const LaunchBanner = () => {
  const [visible, setVisible] = useState(false);
  const navigate = useNavigate();
  const { user, role } = useAuth();

  useEffect(() => {
    const dismissed = typeof window !== 'undefined' && localStorage.getItem(STORAGE_KEY) === '1';
    if (!dismissed) setVisible(true);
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
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -40, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 26 }}
          className="fixed top-0 left-0 right-0 z-[60] bg-gradient-to-r from-accent via-accent to-primary text-accent-foreground shadow-md"
        >
          <div className="max-w-5xl mx-auto px-3 py-2 flex items-center gap-2">
            <Rocket className="w-4 h-4 shrink-0" />
            <p className="text-[12px] sm:text-sm flex-1 leading-snug">
              <span className="font-semibold">Navadhyay launches 30 June! </span>
              <span className="opacity-90">Facing an issue? Share feedback — thanks for supporting us 💙</span>
            </p>
            <button
              onClick={goFeedback}
              className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold bg-white/15 hover:bg-white/25 rounded-full px-2.5 py-1"
            >
              <MessageSquareHeart className="w-3 h-3" /> Feedback
            </button>
            <button
              onClick={goFeedback}
              className="sm:hidden p-1.5 rounded-full bg-white/15 hover:bg-white/25"
              aria-label="Send feedback"
            >
              <MessageSquareHeart className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={dismiss}
              className="p-1 rounded-full hover:bg-white/15"
              aria-label="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default LaunchBanner;
