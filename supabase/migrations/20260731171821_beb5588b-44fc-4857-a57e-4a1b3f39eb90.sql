CREATE OR REPLACE FUNCTION public.guard_workspace_member_invite_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Owners/admins of the workspace may change anything.
  IF OLD.library_id IN (SELECT public.get_admin_library_ids(auth.uid())) THEN
    RETURN NEW;
  END IF;

  -- Everyone else (invitees accepting an invite) may only flip acceptance state.
  NEW.library_id    := OLD.library_id;
  NEW.owner_id      := OLD.owner_id;
  NEW.role          := OLD.role;
  NEW.invite_code   := OLD.invite_code;
  NEW.invited_email := OLD.invited_email;
  NEW.created_at    := OLD.created_at;

  IF NEW.status NOT IN ('accepted', 'declined', 'pending') THEN
    RAISE EXCEPTION 'Invitees may only accept or decline an invite';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_workspace_member_invite_update ON public.workspace_members;
CREATE TRIGGER guard_workspace_member_invite_update
BEFORE UPDATE ON public.workspace_members
FOR EACH ROW EXECUTE FUNCTION public.guard_workspace_member_invite_update();