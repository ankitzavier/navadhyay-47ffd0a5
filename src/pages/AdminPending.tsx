import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Hourglass, MessageCircle, LogOut, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';

const FOUNDER_EMAIL = 'ankitzavier@gmail.com';

const AdminPending = () => {
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();
  const status = (profile as any)?.admin_status as string | undefined;
  const rejected = status === 'rejected';

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <Card className="shadow-lg border-0 overflow-hidden">
          <div className={`p-6 text-center ${rejected ? 'bg-destructive/10' : 'bg-accent/10'}`}>
            <div className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center mb-3 ${rejected ? 'bg-destructive/20' : 'bg-accent/20'}`}>
              <Hourglass className={`w-8 h-8 ${rejected ? 'text-destructive' : 'text-accent'}`} />
            </div>
            <h1 className="text-xl font-bold text-foreground">
              {rejected ? 'Account not approved 😔' : '⏳ Aapka account review me hai'}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {rejected
                ? 'Master admin ne aapka account approve nahi kiya.'
                : 'Hum aapka admin account verify kar rahe hain. Usually 24 hours me complete ho jata hai.'}
            </p>
          </div>

          <CardContent className="p-6 space-y-3">
            <p className="text-sm text-foreground">
              {rejected
                ? 'Agar aapko lagta hai ye galti se hua, founder se baat karein.'
                : 'Tab tak aap profile setup kar sakte ho. Approval ke baad hi listings/students manage kar paoge.'}
            </p>

            <a
              href={`mailto:${FOUNDER_EMAIL}?subject=Admin%20account%20approval%20request`}
              className="flex items-center gap-3 p-3 rounded-xl border border-border hover:border-accent hover:bg-accent/5 transition-colors"
            >
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                <MessageCircle className="w-5 h-5 text-accent" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">Chat with founder</p>
                <p className="text-[11px] text-muted-foreground">{FOUNDER_EMAIL}</p>
              </div>
              <Mail className="w-4 h-4 text-muted-foreground" />
            </a>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <Button variant="outline" onClick={() => navigate('/student/home')}>
                Browse as student
              </Button>
              <Button variant="ghost" onClick={signOut} className="text-destructive">
                <LogOut className="w-4 h-4 mr-1" /> Sign out
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default AdminPending;
