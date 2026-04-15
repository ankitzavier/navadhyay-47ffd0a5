import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export function useLibrary() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['library', user?.id],
    retry: 1,
    staleTime: 1000 * 30, // 30 seconds — avoid stale cache after onboarding
    refetchOnMount: 'always' as const,
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('libraries')
        .select('*')
        .eq('admin_id', user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });
}
