import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/**
 * One global realtime listener that invalidates all per-user profile caches
 * whenever any row in `profiles` changes. This makes username / display_name /
 * avatar updates appear instantly across every open tab and device.
 *
 * Mount once at the app root (inside an authenticated tree).
 */
export function useProfilePresence() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel('global-profile-presence')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles' },
        (payload) => {
          const userId = (payload.new as any)?.user_id;
          if (!userId) return;
          // Invalidate any query keyed by this user's profile so feeds refetch
          queryClient.invalidateQueries({ queryKey: ['profile', userId] });
          queryClient.invalidateQueries({ queryKey: ['listing-poster', userId] });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);
}
