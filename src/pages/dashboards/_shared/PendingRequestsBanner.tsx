import { Card, CardContent } from '@/components/ui/card';
import { motion } from 'framer-motion';
import { useNavigate } from '@/lib/router-compat';
import { VecBell } from '@/components/vectors';

const PendingRequestsBanner = ({ count, label = 'Pending Request' }: { count: number; label?: string }) => {
  const navigate = useNavigate();
  if (!count) return null;
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-6">
      <Card className="border-accent/30 bg-accent/5 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/membership-requests')}>
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-accent/10 text-accent flex items-center justify-center">
              <VecBell size={24} />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{count} {label}{count > 1 ? 's' : ''}</p>
              <p className="text-xs text-muted-foreground">Tap to review and approve</p>
            </div>
          </div>
          <span className="text-xs text-accent font-medium">View →</span>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default PendingRequestsBanner;
