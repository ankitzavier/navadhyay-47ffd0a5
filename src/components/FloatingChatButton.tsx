import { MessageCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

const FloatingChatButton = () => {
  const navigate = useNavigate();
  return (
    <motion.button
      initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.5, type: 'spring' }}
      onClick={() => navigate('/student/chat')}
      className="fixed bottom-20 right-4 z-40 w-14 h-14 rounded-full bg-accent text-accent-foreground shadow-lg hover:shadow-xl transition-shadow flex items-center justify-center active:scale-95"
      aria-label="Open AI Chat"
    >
      <MessageCircle className="w-6 h-6" />
    </motion.button>
  );
};

export default FloatingChatButton;
