
-- 1. PGs: revoke contact_phone column SELECT from broad reads.
REVOKE SELECT (contact_phone) ON public.pgs FROM authenticated, anon, public;

-- 2. Hostels: same treatment for contact_phone.
REVOKE SELECT (contact_phone) ON public.hostels FROM authenticated, anon, public;

-- 3. Workspace members: revoke sensitive columns from broad reads.
-- Owners (admins) read via their ALL policy with table-level grants; invitees use invite_code claim flow.
REVOKE SELECT (accept_token, requested_phone, requested_name, invited_email)
  ON public.workspace_members FROM authenticated, anon, public;

-- 4. Micro-tasks: prevent creator from editing core fields after task is claimed.
DROP POLICY IF EXISTS "Creators can edit only open unclaimed tasks" ON public.micro_tasks;
CREATE POLICY "Creators can edit only open unclaimed tasks"
ON public.micro_tasks
FOR UPDATE
TO authenticated
USING (
  auth.uid() = created_by
  AND status = 'open'
  AND claimed_by IS NULL
)
WITH CHECK (
  auth.uid() = created_by
  AND status = 'open'
  AND claimed_by IS NULL
);
