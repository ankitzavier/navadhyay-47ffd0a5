import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowLeft, Copy, Share2, Users, Heart, Rocket } from 'lucide-react';
import { useNavigate } from '@/lib/router-compat';
import StudentBottomNav from '@/components/StudentBottomNav';
import { toast } from 'sonner';
import { triggerHaptic } from '@/hooks/usePullToRefresh';
import { motion } from 'framer-motion';
import referAsset from '@/assets/refer-friends.png.asset.json';

const InviteFriends = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const code = (profile as any)?.referral_code || '';

  const shareLink = `Join Navadhyay with my code: ${code}\nhttps://navadhyay.lovable.app/auth?ref=${code}`;

  const copyCode = () => {
    if (code) {
      navigator.clipboard.writeText(shareLink);
      triggerHaptic();
      toast.success('Referral link copied!');
    }
  };

  const shareNative = async () => {
    if (navigator.share) {
      await navigator.share({ title: 'Join Navadhyay', text: shareLink });
    } else {
      copyCode();
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6 max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground">Invite Friends</h1>
        </div>

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-0 shadow-md mb-6 bg-gradient-to-br from-pink-500/15 via-accent/10 to-orange-500/10 relative overflow-hidden">
            <span className="absolute top-3 right-3 text-[10px] bg-pink-500 text-white px-2 py-0.5 rounded-full font-bold shadow-sm">💸 NEW</span>
            <CardContent className="p-6 text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-pink-500 to-orange-500 flex items-center justify-center mx-auto mb-4 shadow-lg">
                <Share2 className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-lg font-bold text-foreground mb-2">Help Your Friends Succeed!</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                When you invite a friend to Navadhyay, you're not just sharing an app — you're helping them discover study spaces, find affordable hostels & PGs, access free notes, and connect with their local student community.
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <div className="space-y-4 mb-6">
          <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
            <Card className="border-0 shadow-xs">
              <CardContent className="p-4 flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center shrink-0"><Users className="w-5 h-5 text-blue-600" /></div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Connect Locally</p>
                  <p className="text-xs text-muted-foreground">Help friends find libraries, hostels & PGs in their city. No more searching random websites!</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }}>
            <Card className="border-0 shadow-xs">
              <CardContent className="p-4 flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-pink-500/10 flex items-center justify-center shrink-0"><Heart className="w-5 h-5 text-pink-600" /></div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Level Up Together</p>
                  <p className="text-xs text-muted-foreground">Both you and your friend get a level boost! The more friends, the higher your rank on the leaderboard.</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
            <Card className="border-0 shadow-xs">
              <CardContent className="p-4 flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center shrink-0"><Rocket className="w-5 h-5 text-green-600" /></div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Earn Opportunities</p>
                  <p className="text-xs text-muted-foreground">Friends can discover earning apps, sell notes, offer tuition — all through Navadhyay's student network.</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Referral Code */}
        <Card className="border-0 shadow-md mb-4">
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Your Referral Code</p>
            <div className="flex items-center gap-2 mb-4">
              <div className="flex-1 bg-muted rounded-xl px-4 py-4 font-mono text-lg text-foreground tracking-widest text-center font-bold">
                {code || '--------'}
              </div>
              <Button variant="outline" size="icon" className="h-12 w-12" onClick={copyCode}>
                <Copy className="w-5 h-5" />
              </Button>
            </div>
            <Button className="w-full h-12" onClick={shareNative}>
              <Share2 className="w-4 h-4 mr-2" /> Share with Friends
            </Button>
            {(profile as any)?.referral_count > 0 && (
              <p className="text-sm text-accent mt-3 font-medium text-center">🎯 {(profile as any).referral_count} friends already joined!</p>
            )}
          </CardContent>
        </Card>

        {/* Closing illustration */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="text-center pb-4"
        >
          <h3 className="text-base font-bold text-foreground">Help Your Friend</h3>
          <p className="text-xs text-muted-foreground mt-1 mb-2">
            {profile?.display_name ? `${profile.display_name}, refer` : 'Refer'} your friends and let the love spread!
          </p>
          <img
            src={referAsset.url}
            alt="Students sharing Navadhyay with friends"
            loading="lazy"
            className="w-full max-w-xs mx-auto rounded-2xl"
          />
        </motion.div>
      </div>
      <StudentBottomNav />
    </div>
  );
};

export default InviteFriends;
