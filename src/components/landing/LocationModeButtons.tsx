import { useState } from 'react';
import { MapPin, Globe2, Loader2 } from 'lucide-react';
import { useNavigate } from '@/lib/router-compat';
import { toast } from 'sonner';
import { requestGeolocation, setDiscoveryMode } from '@/lib/geo';
import { Button } from '@/components/ui/button';

const LocationModeButtons = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState<'nearby' | 'all' | null>(null);

  const handleNearby = async () => {
    setLoading('nearby');
    try {
      const coords = await requestGeolocation();
      setDiscoveryMode('nearby', coords);
      toast.success('Location mil gayi — nearby dikha rahe hain');
      navigate('/student/explore');
    } catch {
      setDiscoveryMode('all');
      toast.error('Location off hai — All India mode chalu kiya');
      navigate('/student/explore');
    } finally {
      setLoading(null);
    }
  };

  const handleAll = () => {
    setLoading('all');
    setDiscoveryMode('all');
    navigate('/student/explore');
  };

  return (
    <div className="inline-flex max-w-full items-center gap-1 rounded-full border border-border bg-muted/50 p-1" role="group" aria-label="Choose discovery area">
      <Button
        variant="ghost"
        onClick={handleNearby}
        disabled={loading !== null}
        className="h-10 min-w-32 gap-2 rounded-full bg-accent/10 px-4 text-accent hover:bg-accent/20 hover:text-accent disabled:opacity-60"
      >
            {loading === 'nearby' ? (
               <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
               <MapPin className="h-4 w-4" />
            )}
        <span>Near Me</span>
      </Button>

      <Button
        variant="ghost"
        onClick={handleAll}
        disabled={loading !== null}
        className="h-10 min-w-32 gap-2 rounded-full px-4 text-muted-foreground hover:text-foreground disabled:opacity-60"
      >
            {loading === 'all' ? (
               <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
               <Globe2 className="h-4 w-4" />
            )}
        <span>All India</span>
      </Button>
    </div>
  );
};

export default LocationModeButtons;
