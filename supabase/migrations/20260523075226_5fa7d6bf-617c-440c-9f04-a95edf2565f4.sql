
-- ============ LISTINGS ============
DROP POLICY IF EXISTS "Anyone authenticated can view listings" ON public.listings;

CREATE POLICY "Owners can view own listings"
ON public.listings FOR SELECT TO authenticated
USING (auth.uid() = user_id);

-- Masked view that all authenticated users can read
CREATE OR REPLACE VIEW public.listings_public
WITH (security_invoker = false) AS
SELECT
  id, user_id, type, title, description, price,
  image_url, image_urls, tags, city, area,
  facilities, google_review_link, access_code,
  approval_status, flagged, sold_at, created_at,
  hide_contact, hide_address,
  CASE WHEN hide_contact THEN NULL ELSE contact END AS contact,
  CASE WHEN hide_address THEN NULL ELSE address END AS address,
  CASE WHEN hide_address THEN NULL ELSE pin_code END AS pin_code
FROM public.listings
WHERE approval_status = 'approved' AND flagged = false;

GRANT SELECT ON public.listings_public TO authenticated, anon;

-- ============ PROFILES ============
DROP POLICY IF EXISTS "Anyone authenticated can view profiles" ON public.profiles;

-- Library admins can read profiles of their library's student members
CREATE POLICY "Library admins can view their members' profiles"
ON public.profiles FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.student_memberships sm
    WHERE sm.student_user_id = profiles.user_id
      AND sm.library_id IN (
        SELECT id FROM public.libraries WHERE admin_id = auth.uid()
      )
  )
);

-- Public-safe view for general browsing (chat partners, listings authors, leaderboard, etc.)
CREATE OR REPLACE VIEW public.profiles_public
WITH (security_invoker = false) AS
SELECT
  user_id, display_name, avatar_url, username, is_verified, created_at
FROM public.profiles;

GRANT SELECT ON public.profiles_public TO authenticated, anon;
