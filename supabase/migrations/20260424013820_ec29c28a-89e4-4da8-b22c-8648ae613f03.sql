ALTER TABLE public.workspace_members
  ADD COLUMN IF NOT EXISTS invite_code text UNIQUE,
  ADD COLUMN IF NOT EXISTS requested_name text,
  ADD COLUMN IF NOT EXISTS requested_phone text,
  ADD COLUMN IF NOT EXISTS requested_role text;

ALTER TABLE public.workspace_members ALTER COLUMN invited_email DROP NOT NULL;

DROP POLICY IF EXISTS "Public can read invite by code" ON public.workspace_members;
CREATE POLICY "Public can read invite by code"
  ON public.workspace_members FOR SELECT
  TO anon, authenticated
  USING (invite_code IS NOT NULL);

DROP POLICY IF EXISTS "Anyone can claim invite by code" ON public.workspace_members;
CREATE POLICY "Anyone can claim invite by code"
  ON public.workspace_members FOR UPDATE
  TO authenticated
  USING (invite_code IS NOT NULL AND status = 'pending')
  WITH CHECK (invite_code IS NOT NULL);

CREATE INDEX IF NOT EXISTS idx_workspace_members_invite_code ON public.workspace_members(invite_code) WHERE invite_code IS NOT NULL;