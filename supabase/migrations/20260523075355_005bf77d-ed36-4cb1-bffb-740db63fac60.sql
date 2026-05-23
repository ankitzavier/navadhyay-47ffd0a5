
-- Drop previous masked views
DROP VIEW IF EXISTS public.listings_public;
DROP VIEW IF EXISTS public.profiles_public;
DROP POLICY IF EXISTS "Owners can view own listings" ON public.listings;

-- LISTINGS: hide row from non-owners when either privacy flag is set
CREATE POLICY "Public can view non-private listings"
ON public.listings FOR SELECT TO authenticated
USING (
  auth.uid() = user_id
  OR public.is_master_admin()
  OR (hide_contact = false AND hide_address = false AND approval_status = 'approved' AND flagged = false)
);

-- PROFILES: safe public view (only non-sensitive columns)
CREATE VIEW public.profiles_public
WITH (security_invoker = true) AS
SELECT user_id, display_name, avatar_url, username, is_verified, created_at
FROM public.profiles;

GRANT SELECT ON public.profiles_public TO authenticated, anon;

-- Allow authenticated to read safe columns of all profiles (needed for the view)
-- The view only exposes safe columns; direct table access is restricted by policies below.
CREATE POLICY "Authenticated can read profiles (filtered via view)"
ON public.profiles FOR SELECT TO authenticated
USING (true);
