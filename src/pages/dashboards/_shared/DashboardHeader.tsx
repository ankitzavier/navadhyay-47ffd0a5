import { Button } from '@/components/ui/button';
import { MessageCircle, Settings } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from '@/lib/router-compat';
import NotificationBell from '@/components/NotificationBell';

interface Props { title: string; subtitle: string; }

const DashboardHeader = ({ title, subtitle }: Props) => {
  const navigate = useNavigate();
  return (
    <>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-4 md:hidden">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">{title}</h1>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          </div>
          <div className="flex items-center gap-1">
            <NotificationBell />
            <Button variant="ghost" size="icon" onClick={() => navigate('/admin/chat')}>
              <MessageCircle className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </motion.div>

      <div className="hidden md:flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{title}</h1>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <NotificationBell />
          <Button variant="outline" size="sm" className="gap-2" onClick={() => navigate('/admin/chat')}>
            <MessageCircle className="w-4 h-4" /> Messages
          </Button>
          <Button variant="outline" size="sm" className="gap-2" onClick={() => navigate('/settings')}>
            <Settings className="w-4 h-4" /> Settings
          </Button>
        </div>
      </div>
    </>
  );
};

export default DashboardHeader;
