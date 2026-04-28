import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Wifi, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import PlantTimer from '@/components/student/PlantTimer';
import { useAuth } from '@/contexts/AuthContext';
import { flushPending } from '@/lib/offlineStudy';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

const StudyTimer = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  useEffect(() => {
    const onOnline = async () => {
      setOnline(true);
      if (user) {
        await flushPending(user.id);
        queryClient.invalidateQueries({ queryKey: ['study-logs'] });
        queryClient.invalidateQueries({ queryKey: ['profile', user.id] });
      }
    };
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    // Initial flush
    if (online && user) {
      flushPending(user.id).then(({ logs, sessions }) => {
        if (logs || sessions) {
          queryClient.invalidateQueries({ queryKey: ['study-logs'] });
          queryClient.invalidateQueries({ queryKey: ['profile', user.id] });
        }
      });
    }
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [user, queryClient, online]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20 pb-10">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b px-4 py-3">
        <div className="flex items-center gap-3 max-w-2xl mx-auto">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-lg font-bold text-foreground">Focus Timer</h1>
            <p className="text-xs text-muted-foreground">Grow your plant, grow your focus 🌱</p>
          </div>
          <span className={`inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded-full ${online ? 'bg-emerald-500/10 text-emerald-600' : 'bg-amber-500/10 text-amber-600'}`}>
            {online ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            {online ? 'Online' : 'Offline'}
          </span>
        </div>
      </div>

      <div className="px-4 py-5 max-w-2xl mx-auto space-y-5">
        <PlantTimer />

        <Card className="border-0 shadow-sm bg-accent/5">
          <CardContent className="p-4 space-y-2">
            <p className="text-sm font-semibold text-foreground">Why a 2-hour focus garden?</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              4 cycles of 25-min focus + 5-min break helps your brain stay sharp without burnout.
              Sessions sync to your profile when you're online, and continue saving locally if your data drops.
            </p>
            <ul className="text-[11px] text-muted-foreground space-y-1 pt-2">
              <li>• Phone can lock — your timer keeps counting in the background.</li>
              <li>• Offline: your finished sessions queue and sync when you reconnect.</li>
              <li>• Each completed session blooms a flower 🌹 and unlocks a milestone.</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default StudyTimer;
