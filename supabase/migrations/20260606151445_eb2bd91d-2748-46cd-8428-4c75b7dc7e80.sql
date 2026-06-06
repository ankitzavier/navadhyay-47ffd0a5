
-- 1) Hide sensitive owner phone columns from general SELECT.
-- Owners/master read via existing SECURITY DEFINER RPCs (get_library_phone, get_hostel_phone, get_pg_phone).
REVOKE SELECT (contact_phone) ON public.libraries FROM anon, authenticated;
REVOKE SELECT (contact_phone) ON public.hostels   FROM anon, authenticated;
REVOKE SELECT (contact_phone) ON public.pgs       FROM anon, authenticated;

-- 2) Listings: backfill hide flags so existing rows get masked.
-- (Trigger trg_enforce_listing_hide_flags already masks on write going forward.)
UPDATE public.listings SET contact = NULL WHERE hide_contact = true AND contact IS NOT NULL;
UPDATE public.listings SET address = NULL WHERE hide_address = true AND address IS NOT NULL;

-- 3) Workspace invites: stop exposing accept_token / invite_code through the row.
REVOKE SELECT (accept_token, invite_code) ON public.workspace_members FROM anon, authenticated;

-- 4) Limit realtime profile broadcasts to non-sensitive columns only.
ALTER PUBLICATION supabase_realtime DROP TABLE public.profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles
  (user_id, display_name, avatar_url, username, is_verified);

-- 5) Realtime channel authorization: require authentication for any subscription.
ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated can receive realtime" ON realtime.messages;
CREATE POLICY "Authenticated can receive realtime"
ON realtime.messages
FOR SELECT
TO authenticated
USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated can broadcast realtime" ON realtime.messages;
CREATE POLICY "Authenticated can broadcast realtime"
ON realtime.messages
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);
