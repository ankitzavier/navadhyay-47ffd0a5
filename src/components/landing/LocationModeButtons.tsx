import { useState } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Globe2, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { requestGeolocation, setDiscoveryMode } from '@/lib/geo';

const LocationModeButtons = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState<'nearby' | 'all' | null>(null);

  const handleNearby = async () => {
    setLoading('nearby');
    try {
      const coords = await requestGeolocation();
      setDiscoveryMode('nearby', coords);
      toast.success('Location mil gayi — nearby dikha rahe hain');
      navigate('/auth');
    } catch {
      setDiscoveryMode('all');
      toast.error('Location off hai — All India mode chalu kiya');
      navigate('/auth');
    } finally {
      setLoading(null);
    }
  };

  const handleAll = () => {
    setLoading('all');
    setDiscoveryMode('all');
    navigate('/auth');
  };

  return (
    <div className="grid grid-cols-2 gap-3 max-w-xl">
      <motion.button
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.98 }}
        onClick={handleNearby}
        disabled={loading !== null}
        className="group relative overflow-hidden rounded-2xl border-2 border-accent/40 bg-gradient-to-br from-accent/10 to-accent/5 p-4 text-left transition-all hover:border-accent hover:shadow-luxe disabled:opacity-60"
      >
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-accent/15 flex items-center justify-center">
            {loading === 'nearby' ? (
              <Loader2 className="w-5 h-5 text-accent animate-spin" />
            ) : (
              <MapPin className="w-5 h-5 text-accent" />
            )}
          </div>
          <div>
            <div className="font-semibold text-sm">Near Me</div>
            <div className="text-[11px] text-muted-foreground">Aas-paas ki libraries</div>
          </div>
        </div>
      </motion.button>

      <motion.button
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.98 }}
        onClick={handleAll}
        disabled={loading !== null}
        className="group relative overflow-hidden rounded-2xl border-2 border-border bg-card p-4 text-left transition-all hover:border-foreground/40 hover:shadow-soft disabled:opacity-60"
      >
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-foreground/5 flex items-center justify-center">
            {loading === 'all' ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Globe2 className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="font-semibold text-sm">All India</div>
            <div className="text-[11px] text-muted-foreground">Pure desh me browse karo</div>
          </div>
        </div>
      </motion.button>
    </div>
  );
};

export default LocationModeButtons;
