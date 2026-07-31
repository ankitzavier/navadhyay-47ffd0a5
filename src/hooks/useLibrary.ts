import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { LIBRARY_COLUMNS } from '@/lib/dbColumns';

export function useLibrary() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['library', user?.id],
    retry: 2,
    staleTime: 1000 * 60 * 5,
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('libraries')
        .select(LIBRARY_COLUMNS)
        .eq('admin_id', user.id)
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });
}
