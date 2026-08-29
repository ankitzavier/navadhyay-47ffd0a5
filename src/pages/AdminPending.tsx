import pendingArt from '@/assets/vector-pending-review.png';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldAlert, MessageCircle, LogOut, Mail, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';


import { MASTER_EMAIL } from '@/lib/constants';
const FOUNDER_EMAIL = MASTER_EMAIL;

/**
 * Admin gate shown for two cases:
 * - `is_blocked = true`: account was explicitly suspended.
 * - `admin_status = 'pending' | 'rejected'`: admin signup is awaiting (or was
 *   declined by) master-admin approval. Self-assigning the admin role is no
 *   longer allowed for security reasons.
 */
const AdminPending = () => {
  const navigate = useNavigate();
  const { signOut, profile } = useAuth();
  const isBlocked = (profile as any)?.is_blocked;
  const isRejected = (profile as any)?.admin_status === 'rejected';
  const pending = !isBlocked && !isRejected;

  const headline = isBlocked
    ? 'Account suspended 🚫'
    : isRejected
      ? 'Application declined'
      : 'Approval pending ⏳';
  const blurb = isBlocked
    ? 'Aapka admin account suspend kar diya gaya hai. Agar ye galti se hua, founder se contact karein.'
    : isRejected
      ? 'Aapka admin request approve nahi hua. Details ke liye founder se contact karein.'
      : 'Aapka admin signup master admin ki review me hai. Approval ke baad aap turant dashboard access kar paayenge.';
  const Icon = pending ? Clock : ShieldAlert;

  // NOTE: Tailwind scans source statically, so `bg-${tone}/10` never produced a
  // real class. Use complete literal class strings instead.
  const headerBg = pending ? 'bg-accent/10' : 'bg-destructive/10';
  const badgeBg = pending ? 'bg-accent/20' : 'bg-destructive/20';
  const iconColor = pending ? 'text-accent' : 'text-destructive';

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <Card className="shadow-lg border-0 overflow-hidden">
          <div className={`p-6 text-center ${headerBg}`}>
            <img
              src={pendingArt}
              alt={pending ? 'Application under review' : 'Account access restricted'}
              className="w-40 h-40 mx-auto mb-2 object-contain"
            />
            <div className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center mb-3 ${badgeBg}`}>
              <Icon className={`w-6 h-6 ${iconColor}`} />
            </div>
            <h1 className="text-xl font-bold text-foreground">{headline}</h1>
            <p className="text-sm text-muted-foreground mt-1">{blurb}</p>
          </div>


          <CardContent className="p-6 space-y-3">
            <a
              href={`mailto:${FOUNDER_EMAIL}?subject=Admin%20account%20${pending ? 'approval' : 'appeal'}`}
              className="flex items-center gap-3 p-3 rounded-xl border border-border hover:border-accent hover:bg-accent/5 transition-colors"
            >
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                <MessageCircle className="w-5 h-5 text-accent" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">Contact founder</p>
                <p className="text-[11px] text-muted-foreground">{FOUNDER_EMAIL}</p>
              </div>
              <Mail className="w-4 h-4 text-muted-foreground" />
            </a>

            <div className={`grid ${isBlocked ? 'grid-cols-1' : 'grid-cols-2'} gap-2 pt-2`}>
              {/* `/student/home` is student-only and bounced admins straight back to
                  the dashboard. `/student/search` is the shared (AuthedRoute) browse
                  surface, so this button actually works now. Blocked accounts can't
                  browse at all, so the button is hidden for them. */}
              {!isBlocked && (
                <Button variant="outline" onClick={() => navigate('/student/search')}>
                  Browse listings
                </Button>
              )}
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
