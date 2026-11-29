import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { getPaddleEnvironment } from '@/lib/paddle';

export interface AdminSubscription {
  id: string;
  status: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  trial_end: string | null;
  price_id: string | null;
  paddle_customer_id: string | null;
}

export function useAdminSubscription() {
  const { user, role } = useAuth();
  const [subscription, setSubscription] = useState<AdminSubscription | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSub = useCallback(async () => {
    if (!user) { setSubscription(null); setLoading(false); return; }
    const { data } = await supabase
      .from('admin_subscriptions' as any)
      .select('*')
      .eq('user_id', user.id)
      .eq('environment', getPaddleEnvironment())
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    setSubscription((data as any) || null);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchSub();
    if (!user) return;
    const ch = supabase
      .channel(`admin-sub-${user.id}`)
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'admin_subscriptions',
        filter: `user_id=eq.${user.id}`,
      }, () => fetchSub())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, fetchSub]);

  const isActive = isSubscriptionActive(subscription);

  const isTrial = subscription?.status === 'trialing';
  const trialDaysLeft = subscription?.trial_end
    ? Math.max(0, Math.ceil((new Date(subscription.trial_end).getTime() - Date.now()) / 86400000))
    : 0;

  return {
    subscription,
    loading,
    isActive,
    isTrial,
    trialDaysLeft,
    isAdmin: role === 'admin',
    refetch: fetchSub,
  };
}

export function isSubscriptionActive(
  sub: Pick<AdminSubscription, 'status' | 'current_period_end'> | null,
  now: Date = new Date(),
): boolean {
  if (!sub) return false;
  const end = sub.current_period_end ? new Date(sub.current_period_end) : null;
  if (['active', 'trialing', 'past_due'].includes(sub.status)) return !end || end > now;
  if (sub.status === 'canceled') return !!end && end > now;
  return false;
}
