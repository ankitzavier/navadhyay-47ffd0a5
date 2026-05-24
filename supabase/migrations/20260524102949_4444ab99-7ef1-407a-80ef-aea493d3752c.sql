CREATE TABLE IF NOT EXISTS public.admin_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  stripe_customer_id text,
  stripe_subscription_id text UNIQUE,
  price_id text,
  product_id text,
  status text NOT NULL DEFAULT 'incomplete',
  current_period_end timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  trial_end timestamptz,
  environment text NOT NULL DEFAULT 'sandbox',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_subscriptions_user ON public.admin_subscriptions(user_id, environment);
CREATE INDEX IF NOT EXISTS idx_admin_subscriptions_customer ON public.admin_subscriptions(stripe_customer_id);

ALTER TABLE public.admin_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own subscription"
ON public.admin_subscriptions FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Master admin can view all subscriptions"
ON public.admin_subscriptions FOR SELECT
TO authenticated
USING (is_master_admin());

CREATE POLICY "Master admin can manage subscriptions"
ON public.admin_subscriptions FOR ALL
TO authenticated
USING (is_master_admin())
WITH CHECK (is_master_admin());

CREATE TRIGGER trg_admin_subscriptions_updated_at
BEFORE UPDATE ON public.admin_subscriptions
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.has_active_admin_subscription(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_subscriptions
    WHERE user_id = _user_id
      AND status IN ('active','trialing','past_due')
      AND (current_period_end IS NULL OR current_period_end > now())
  );
$$;