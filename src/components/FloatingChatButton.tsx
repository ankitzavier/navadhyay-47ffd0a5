import { Plus, Compass } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useState } from 'react';
import NaviAssistant from '@/components/student/NaviAssistant';

const FloatingChatButton = () => {
  const navigate = useNavigate();
  const [naviOpen, setNaviOpen] = useState(false);

  return (
    <>
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.4, type: 'spring' }}
        className="fixed bottom-20 right-4 z-40"
      >
        <div className="relative">
          {/* Primary: Navi AI shopping assistant */}
          <button
            onClick={() => setNaviOpen(true)}
            className="relative w-16 h-16 rounded-full bg-gradient-to-br from-accent to-accent/70 text-accent-foreground shadow-xl flex items-center justify-center active:scale-95 transition-transform"
            aria-label="Ask Navi"
            title="Navi — your smart shopping assistant"
          >
            <span className="absolute inset-0 rounded-full bg-accent/40 animate-ping" />
            <Compass className="w-6 h-6 relative" />
            <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 text-[9px] font-bold text-accent-foreground bg-accent/90 px-1.5 py-0.5 rounded-full shadow-sm">
              Navi
            </span>
          </button>

          {/* Small + chip for create listing */}
          <button
            onClick={() => navigate('/student/create-listing')}
            className="absolute -top-1 -left-1 w-7 h-7 rounded-full bg-card border border-border shadow-md text-foreground flex items-center justify-center active:scale-90 hover:bg-muted transition-colors"
            aria-label="Create Listing"
            title="Create listing"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </motion.div>

      <NaviAssistant open={naviOpen} onClose={() => setNaviOpen(false)} />
    </>
  );
};

export default FloatingChatButton;
