-- Workspace team members for libraries
CREATE TABLE IF NOT EXISTS public.workspace_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  library_id uuid NOT NULL,
  owner_id uuid NOT NULL,
  invited_email text NOT NULL,
  invited_user_id uuid,
  role text NOT NULL DEFAULT 'staff',
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (library_id, invited_email)
);

ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners manage their workspace members"
ON public.workspace_members FOR ALL
TO authenticated
USING (library_id IN (SELECT public.get_admin_library_ids(auth.uid())))
WITH CHECK (library_id IN (SELECT public.get_admin_library_ids(auth.uid())));

CREATE POLICY "Invitees can view their own invites"
ON public.workspace_members FOR SELECT
TO authenticated
USING (invited_user_id = auth.uid());

CREATE TRIGGER trg_workspace_members_updated_at
BEFORE UPDATE ON public.workspace_members
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_workspace_members_library ON public.workspace_members(library_id);
CREATE INDEX IF NOT EXISTS idx_workspace_members_user ON public.workspace_members(invited_user_id);

-- Add coaching/onboarding extras to libraries (most already exist; add what's missing)
ALTER TABLE public.libraries
  ADD COLUMN IF NOT EXISTS about text,
  ADD COLUMN IF NOT EXISTS amenities text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS subjects text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS batches jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS contact_phone text,
  ADD COLUMN IF NOT EXISTS website text;
