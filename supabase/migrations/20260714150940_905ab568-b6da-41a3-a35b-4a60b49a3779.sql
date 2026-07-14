
-- 1) Realtime: remove unscoped broad broadcast/receive policies on realtime.messages.
-- Keep only the topic-scoped 'dm:%' policies.
DROP POLICY IF EXISTS "Authenticated can broadcast realtime" ON realtime.messages;
DROP POLICY IF EXISTS "Authenticated can receive realtime" ON realtime.messages;

-- 2) Hostels: hide contact_phone from unauthenticated (anon) users.
-- Postgres RLS can't mask columns, so use column-level privileges.
REVOKE SELECT (contact_phone) ON public.hostels FROM anon;

-- Expose phone only to the owner via a SECURITY DEFINER function (mirrors get_library_phone).
CREATE OR REPLACE FUNCTION public.get_hostel_phone(_hostel_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT contact_phone
  FROM public.hostels
  WHERE id = _hostel_id
    AND owner_id = auth.uid()
$$;

GRANT EXECUTE ON FUNCTION public.get_hostel_phone(uuid) TO authenticated;
