
-- 1. Public marketplace: replace "Public can view non-private listings" policy
DROP POLICY IF EXISTS "Public can view non-private listings" ON public.listings;

CREATE POLICY "Anyone authenticated can view approved listings"
ON public.listings
FOR SELECT
TO authenticated
USING (
  (auth.uid() = user_id)
  OR is_master_admin()
  OR (approval_status = 'approved' AND flagged = false)
);

-- 2. Flip defaults for privacy toggles (new rows only)
ALTER TABLE public.listings ALTER COLUMN hide_address SET DEFAULT false;
ALTER TABLE public.listings ALTER COLUMN hide_contact SET DEFAULT false;

-- 3. Expand profiles_public view with safe public fields
DROP VIEW IF EXISTS public.profiles_public;
CREATE VIEW public.profiles_public
WITH (security_invoker=on) AS
SELECT
  user_id,
  display_name,
  avatar_url,
  username,
  is_verified,
  created_at,
  COALESCE(study_sessions, 0) AS study_sessions,
  city,
  pin_code,
  bio
FROM public.profiles;

GRANT SELECT ON public.profiles_public TO authenticated, anon;

-- Allow anyone signed-in to read minimal public profile data via the view's base table
-- (view uses security_invoker, so the underlying RLS must permit it).
DROP POLICY IF EXISTS "Authenticated can view public profile fields" ON public.profiles;
CREATE POLICY "Authenticated can view public profile fields"
ON public.profiles
FOR SELECT
TO authenticated
USING (true);

-- 4. Realtime publication
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.listings;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
