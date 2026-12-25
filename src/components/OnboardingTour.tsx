import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';

const tourSteps = [
  {
    title: 'Search Everything 🔍',
    description: 'Find libraries, hostels, PGs, coaching centers and more — all in one place!',
    emoji: '🔍',
  },
  {
    title: 'List & Earn 💰',
    description: 'Create listings for rooms, tutoring, notes — earn money from your skills!',
    emoji: '💰',
  },
  {
    title: 'Study Tools 🛠',
    description: 'Use the Study Timer, AI Chatbot, and Notes to boost your productivity.',
    emoji: '📖',
  },
  {
    title: 'Track Progress 🏆',
    description: 'Check-in daily, build streaks, level up and climb the leaderboard!',
    emoji: '🎮',
  },
];

const TOUR_KEY = 'navadhyay_tour_done';

const OnboardingTour = () => {
  const { profile } = useAuth();
  const [step, setStep] = useState(0);
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Don't show tour if onboarding isn't complete yet
    if (!(profile as any)?.onboarding_complete) return;
    const done = localStorage.getItem(TOUR_KEY);
    if (!done) {
      const timer = setTimeout(() => setShow(true), 1500);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [profile]);

  const finish = () => {
    setShow(false);
    localStorage.setItem(TOUR_KEY, 'true');
  };

  const next = () => {
    if (step < tourSteps.length - 1) setStep(s => s + 1);
    else finish();
  };

  if (!show) return null;

  const current = tourSteps[step];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] bg-black/60 flex items-end sm:items-center justify-center p-4"
        onClick={finish}
      >
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          onClick={e => e.stopPropagation()}
          className="w-full max-w-sm bg-card rounded-2xl p-6 shadow-2xl border border-border"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex gap-1.5">
              {tourSteps.map((_, i) => (
                <div key={i} className={`h-1.5 rounded-full transition-all ${i === step ? 'w-6 bg-accent' : 'w-1.5 bg-muted'}`} />
              ))}
            </div>
            <button onClick={finish} className="p-1 rounded-lg hover:bg-muted">
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>

          <div className="text-center py-4">
            <div className="text-5xl mb-4">{current.emoji}</div>
            <h3 className="text-lg font-bold text-foreground mb-2">{current.title}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{current.description}</p>
          </div>

          <div className="flex gap-2 mt-4">
            {step < tourSteps.length - 1 ? (
              <>
                <Button variant="ghost" className="flex-1" onClick={finish}>Skip</Button>
                <Button className="flex-1 gap-1" onClick={next}>
                  Next <ArrowRight className="w-4 h-4" />
                </Button>
              </>
            ) : (
              <Button className="w-full" onClick={finish}>
                Let's Go! 🚀
              </Button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default OnboardingTour;
