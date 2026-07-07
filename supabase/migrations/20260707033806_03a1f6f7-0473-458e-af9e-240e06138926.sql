
DROP POLICY IF EXISTS "Invitees can view their own invites" ON public.workspace_members;

CREATE OR REPLACE FUNCTION public.get_my_workspace_invites()
RETURNS TABLE(
  id uuid,
  library_id uuid,
  owner_id uuid,
  invited_email text,
  invited_user_id uuid,
  role text,
  requested_role text,
  requested_name text,
  requested_phone text,
  status text,
  accepted_at timestamptz,
  token_expires_at timestamptz,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, library_id, owner_id, invited_email, invited_user_id, role,
         requested_role, requested_name, requested_phone, status,
         accepted_at, token_expires_at, created_at
  FROM public.workspace_members
  WHERE invited_user_id = auth.uid()
     OR invited_email = (SELECT email FROM auth.users WHERE id = auth.uid())::text;
$$;

GRANT EXECUTE ON FUNCTION public.get_my_workspace_invites() TO authenticated;
