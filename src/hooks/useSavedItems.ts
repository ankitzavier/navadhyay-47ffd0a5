import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export type SavedItemType = 'listing' | 'library' | 'hostel' | 'pg';

export const useSavedItems = (type?: SavedItemType) => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['saved-items', user?.id, type ?? 'all'],
    enabled: !!user,
    queryFn: async () => {
      let q = supabase.from('saved_items' as any).select('*').eq('user_id', user!.id).order('created_at', { ascending: false });
      if (type) q = q.eq('item_type', type);
      const { data, error } = await q;
      if (error) throw error;
      return (data as any[]) || [];
    },
  });
};

export const useIsSaved = (itemType: SavedItemType, itemId?: string) => {
  const { data } = useSavedItems(itemType);
  return !!data?.find((s: any) => s.item_id === itemId);
};

export const useToggleSave = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ itemType, itemId, currentlySaved }: { itemType: SavedItemType; itemId: string; currentlySaved: boolean }) => {
      if (!user) throw new Error('Sign in to save items');
      if (currentlySaved) {
        const { error } = await supabase.from('saved_items' as any).delete().eq('user_id', user.id).eq('item_type', itemType).eq('item_id', itemId);
        if (error) throw error;
        return { saved: false };
      } else {
        const { error } = await supabase.from('saved_items' as any).insert({ user_id: user.id, item_type: itemType, item_id: itemId });
        if (error) throw error;
        return { saved: true };
      }
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['saved-items'] });
      toast.success(res.saved ? '💾 Saved' : 'Removed from saves');
    },
    onError: (e: any) => toast.error(e.message || 'Could not update'),
  });
};
