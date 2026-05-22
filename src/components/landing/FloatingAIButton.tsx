import { MessageCircle, X, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AISearchBar from './AISearchBar';

const FloatingAIButton = () => {
  const [open, setOpen] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setShowHint(true), 1200);
    const t2 = setTimeout(() => setShowHint(false), 6000);
    return () => { clearTimeout(t); clearTimeout(t2); };
  }, []);

  // Hide while hero AI bar is on screen, reappear after scrolling past it
  useEffect(() => {
    let io: IntersectionObserver | null = null;
    let cancelled = false;
    const attach = () => {
      if (cancelled) return;
      const hero = document.getElementById('hero-ai');
      if (!hero) { window.setTimeout(attach, 200); return; }
      try {
        io = new IntersectionObserver(
          ([e]) => setHidden(!!e?.isIntersecting),
          { threshold: 0.1 }
        );
        io.observe(hero);
      } catch { /* noop */ }
    };
    attach();
    return () => { cancelled = true; if (io) io.disconnect(); };
  }, []);

  return (
    <>
      {/* Sheet / popover */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[70] bg-foreground/40 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 28 }}
              className="fixed z-[71] left-3 right-3 bottom-3 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[420px] rounded-2xl bg-card border border-border shadow-luxe p-5"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2 text-accent text-[0.65rem] uppercase tracking-[0.3em]">
                    <Sparkles className="w-3 h-3" /> Navadhyay AI
                  </div>
                  <div className="font-display italic text-xl mt-1 leading-tight">Ask anything about libraries, PGs or study.</div>
                </div>
                <button onClick={() => setOpen(false)} className="p-1 -m-1 text-muted-foreground hover:text-foreground" aria-label="Close">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <AISearchBar autoFocus compact />
              <p className="mt-3 text-[11px] text-muted-foreground">
                You'll be taken to sign in to see the full answer in the app.
              </p>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* FAB */}
      <AnimatePresence>
        {!hidden && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 22 }}
            className="fixed z-[60] right-4 bottom-4 sm:right-6 sm:bottom-6 flex items-end gap-2"
          >
            <AnimatePresence>
              {showHint && !open && (
                <motion.div
                  initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }}
                  className="mb-1 mr-1 hidden sm:block bg-card border border-border rounded-full px-3 py-1.5 text-xs shadow-soft"
                >
                  Ask anything →
                </motion.div>
              )}
            </AnimatePresence>

            <button
              onClick={() => setOpen(true)}
              className="relative h-14 w-14 rounded-full bg-gradient-indigo text-accent-foreground shadow-luxe flex items-center justify-center"
              aria-label="Open AI assistant"
            >
              <span className="absolute inset-0 rounded-full bg-accent/40 animate-ping" />
              <MessageCircle className="w-6 h-6 relative" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default FloatingAIButton;
