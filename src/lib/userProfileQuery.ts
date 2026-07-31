import { supabase } from '@/integrations/supabase/client';
import { LIBRARY_COLUMNS, LISTING_COLUMNS } from '@/lib/dbColumns';

export const userProfileQueryKey = (username: string) =>
  ['user-profile', username.toLowerCase().replace(/^@/, '')];

export async function fetchUserProfile(username: string) {
  const clean = username.replace(/^@/, '');
  const { data: prof } = await supabase
    .from('profiles_public')
    .select('*')
    .ilike('username', clean)
    .maybeSingle();
  if (!prof) return { profile: null, library: null, listings: [] as any[] };

  const [{ data: libs }, { data: lst }] = await Promise.all([
    supabase.from('libraries').select(LIBRARY_COLUMNS).eq('admin_id', prof.user_id).limit(1),
    supabase
      .from('listings')
      .select(LISTING_COLUMNS)
      .eq('user_id', prof.user_id)
      .order('created_at', { ascending: false }),
  ]);
  // Cast profile to any: private fields are hidden by RLS for non-owners and
  // resolve to undefined; UI conditionals (hide_address, etc.) handle absence safely.
  return { profile: prof as any, library: libs?.[0] || null, listings: (lst || []) as any[] };
}
