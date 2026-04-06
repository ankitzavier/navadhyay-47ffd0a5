import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import StudentBottomNav from '@/components/StudentBottomNav';
import { ArrowLeft, Lock, Rocket } from 'lucide-react';

const EarnMoney = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-lg border-b border-border px-4 py-3">
        <div className="flex items-center gap-3 max-w-lg mx-auto">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <div>
            <h1 className="text-base font-bold text-foreground">Earn Money 💸</h1>
            <p className="text-[10px] text-muted-foreground">Complete tasks and earn rewards</p>
          </div>
        </div>
      </div>

      <div className="px-4 mt-8 max-w-lg mx-auto">
        <Card className="border border-dashed border-border shadow-none">
          <CardContent className="p-8 flex flex-col items-center gap-4 text-center">
            <div className="w-20 h-20 rounded-3xl bg-muted flex items-center justify-center">
              <Lock className="w-10 h-10 text-muted-foreground" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground">Coming Soon!</h2>
              <p className="text-sm text-muted-foreground mt-2">
                Earn money by completing surveys, tasks, and offers — powered by PubScale offerwall.
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                We're working hard to bring you the best earning opportunities. Stay tuned!
              </p>
            </div>
            <Badge variant="secondary" className="text-xs gap-1.5">
              <Rocket className="w-3 h-3" /> Launching Soon
            </Badge>
          </CardContent>
        </Card>
      </div>

      <StudentBottomNav />
    </div>
  );
};

export default EarnMoney;
