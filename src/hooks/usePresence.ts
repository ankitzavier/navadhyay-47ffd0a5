import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Global presence: every signed-in user tracks themselves on a shared
 * `online-users` channel. `usePresence(partnerId)` returns whether that
 * partner is currently online (any tab connected) and, if not, their
 * last_seen timestamp.
 */
export function useOwnPresence() {
  const { user } = useAuth();
  useEffect(() => {
    if (!user) return;
    const channel = supabase.channel('online-users', {
      config: { presence: { key: user.id } },
    });
    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ online_at: new Date().toISOString() });
      }
    });
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);
}

export function usePartnerPresence(partnerId?: string | null) {
  const [online, setOnline] = useState(false);
  const [lastSeen, setLastSeen] = useState<string | null>(null);

  useEffect(() => {
    if (!partnerId) return;
    const channel = supabase.channel('online-users');
    const recompute = () => {
      const state = channel.presenceState() as Record<string, any[]>;
      const presences = state[partnerId];
      if (presences && presences.length > 0) {
        setOnline(true);
        setLastSeen(presences[0]?.online_at || null);
      } else {
        setOnline(false);
      }
    };
    channel
      .on('presence', { event: 'sync' }, recompute)
      .on('presence', { event: 'join' }, recompute)
      .on('presence', { event: 'leave' }, recompute)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [partnerId]);

  return { online, lastSeen };
}
