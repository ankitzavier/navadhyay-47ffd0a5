import { useNavigate, useParams } from '@/lib/router-compat';
import { motion } from 'framer-motion';
import { Shield, ArrowRight, ListChecks } from 'lucide-react';
import { Button } from '@/components/ui/button';

const ListingUnderReview = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 py-10">
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 18 }}
        className="w-24 h-24 rounded-full bg-accent/10 flex items-center justify-center mb-6"
      >
        <Shield className="w-12 h-12 text-accent" />
      </motion.div>

      <motion.h1
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.15 }}
        className="text-2xl font-bold text-foreground text-center"
      >
        Aapki listing review me hai 🛡️
      </motion.h1>

      <motion.p
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.25 }}
        className="text-sm text-muted-foreground text-center mt-3 max-w-sm"
      >
        Hum ek quick safety check kar rahe hain. Approve hone ke baad sab dekh sakenge — aapko notification mil jayega 🔔
      </motion.p>

      <motion.div
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="mt-8 w-full max-w-sm space-y-2"
      >
        <Button className="w-full h-12 gap-2" onClick={() => navigate('/student/listings')}>
          <ListChecks className="w-4 h-4" /> View my listings
        </Button>
        <Button variant="outline" className="w-full h-11 gap-2" onClick={() => navigate('/student/home')}>
          Go home <ArrowRight className="w-4 h-4" />
        </Button>
      </motion.div>

      {id && (
        <p className="text-[10px] text-muted-foreground mt-6 font-mono">ref: {id.slice(0, 8)}</p>
      )}
    </div>
  );
};

export default ListingUnderReview;
