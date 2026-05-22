import { Plus, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useState } from 'react';
import StudentAIAssistant from '@/components/student/StudentAIAssistant';

const FloatingChatButton = () => {
  const navigate = useNavigate();
  const [aiOpen, setAiOpen] = useState(false);

  return (
    <>
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.4, type: 'spring' }}
        className="fixed bottom-20 right-4 z-40"
      >
        <div className="relative">
          {/* Primary AI button */}
          <button
            onClick={() => setAiOpen(true)}
            className="relative w-16 h-16 rounded-full bg-gradient-to-br from-accent to-accent/70 text-accent-foreground shadow-xl flex items-center justify-center active:scale-95 transition-transform"
            aria-label="AI Assistant"
          >
            <span className="absolute inset-0 rounded-full bg-accent/40 animate-ping" />
            <Sparkles className="w-6 h-6 relative" />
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

      <StudentAIAssistant open={aiOpen} onClose={() => setAiOpen(false)} />
    </>
  );
};

export default FloatingChatButton;
