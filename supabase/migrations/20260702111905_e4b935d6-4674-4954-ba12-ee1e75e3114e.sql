
-- 1. Revoke column-level SELECT on contact_phone from anon/authenticated
REVOKE SELECT (contact_phone) ON public.hostels FROM anon, authenticated;
REVOKE SELECT (contact_phone) ON public.libraries FROM anon, authenticated;
REVOKE SELECT (contact_phone) ON public.pgs FROM anon, authenticated;

-- Re-grant remaining columns explicitly to keep normal reads working.
-- (Column REVOKE only removes that one column; other columns remain readable
-- because table-level SELECT was granted historically. No re-grant needed.)

-- 2. Hide accept_token & invite_code from invitees (column-level revoke)
REVOKE SELECT (accept_token, invite_code) ON public.workspace_members FROM anon, authenticated;

-- 3. Trigger to stop invitees from tampering with sensitive columns.
CREATE OR REPLACE FUNCTION public.prevent_invitee_tampering()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  is_owner boolean;
BEGIN
  -- Master admin & workspace owner may change anything
  IF public.is_master_admin() THEN
    RETURN NEW;
  END IF;
  SELECT EXISTS (
    SELECT 1 FROM public.libraries l
    WHERE l.id = OLD.library_id AND l.admin_id = auth.uid()
  ) INTO is_owner;
  IF is_owner THEN
    RETURN NEW;
  END IF;

  -- Non-owner invitee: only status / invited_user_id / accepted_at may change
  IF NEW.library_id       IS DISTINCT FROM OLD.library_id
  OR NEW.owner_id         IS DISTINCT FROM OLD.owner_id
  OR NEW.invited_email    IS DISTINCT FROM OLD.invited_email
  OR NEW.role             IS DISTINCT FROM OLD.role
  OR NEW.accept_token     IS DISTINCT FROM OLD.accept_token
  OR NEW.token_expires_at IS DISTINCT FROM OLD.token_expires_at
  OR NEW.invite_code      IS DISTINCT FROM OLD.invite_code
  OR NEW.requested_name   IS DISTINCT FROM OLD.requested_name
  OR NEW.requested_phone  IS DISTINCT FROM OLD.requested_phone
  OR NEW.requested_role   IS DISTINCT FROM OLD.requested_role THEN
    RAISE EXCEPTION 'Invitees can only accept or update status on their invite';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_invitee_tampering ON public.workspace_members;
CREATE TRIGGER trg_prevent_invitee_tampering
BEFORE UPDATE ON public.workspace_members
FOR EACH ROW EXECUTE FUNCTION public.prevent_invitee_tampering();

-- 4. Scrub any legacy listing rows where hide flags weren't applied.
UPDATE public.listings SET contact = NULL WHERE hide_contact IS TRUE AND contact IS NOT NULL;
UPDATE public.listings SET address = NULL WHERE hide_address IS TRUE AND address IS NOT NULL;
