-- Workspace invite token columns
ALTER TABLE public.workspace_members
  ADD COLUMN IF NOT EXISTS accept_token text UNIQUE,
  ADD COLUMN IF NOT EXISTS token_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS accepted_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_workspace_members_accept_token
  ON public.workspace_members(accept_token);

-- Listings facilities
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS facilities text[] DEFAULT '{}'::text[];

-- Allow invitees (matched by email) to view their pending invite
DROP POLICY IF EXISTS "Invitees by email can view their invite" ON public.workspace_members;
CREATE POLICY "Invitees by email can view their invite"
ON public.workspace_members
FOR SELECT
TO authenticated
USING (
  invited_email = (SELECT email FROM auth.users WHERE id = auth.uid())
);

-- Allow invitees (matched by email) to accept their invite (update status / invited_user_id / accepted_at)
DROP POLICY IF EXISTS "Invitees by email can accept their invite" ON public.workspace_members;
CREATE POLICY "Invitees by email can accept their invite"
ON public.workspace_members
FOR UPDATE
TO authenticated
USING (
  invited_email = (SELECT email FROM auth.users WHERE id = auth.uid())
)
WITH CHECK (
  invited_email = (SELECT email FROM auth.users WHERE id = auth.uid())
);