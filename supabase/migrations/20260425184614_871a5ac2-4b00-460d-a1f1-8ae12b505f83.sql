-- 1. Blocked users table
CREATE TABLE public.blocked_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  blocked_user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, blocked_user_id)
);

ALTER TABLE public.blocked_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own blocks"
ON public.blocked_users FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- helper for messages RLS
CREATE OR REPLACE FUNCTION public.is_blocked_by(_sender uuid, _receiver uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS(
    SELECT 1 FROM public.blocked_users
    WHERE user_id = _receiver AND blocked_user_id = _sender
  )
$$;

-- replace messages insert policy to also reject blocked senders
DROP POLICY IF EXISTS "Users can send messages" ON public.messages;
CREATE POLICY "Users can send messages"
ON public.messages FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = sender_id
  AND NOT public.is_blocked_by(auth.uid(), receiver_id)
);

-- 2. Listings: sold_at column
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS sold_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_listings_sold_at ON public.listings(sold_at);
