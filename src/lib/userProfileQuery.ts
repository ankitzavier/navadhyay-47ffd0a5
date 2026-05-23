import { supabase } from '@/integrations/supabase/client';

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
    supabase.from('libraries').select('*').eq('admin_id', prof.user_id).limit(1),
    supabase
      .from('listings')
      .select('*')
      .eq('user_id', prof.user_id)
      .order('created_at', { ascending: false }),
  ]);
  return { profile: prof, library: libs?.[0] || null, listings: (lst || []) as any[] };
}
