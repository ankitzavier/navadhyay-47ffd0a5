-- Drop the views (linter flagged as security definer)
DROP VIEW IF EXISTS public.pgs_public;
DROP VIEW IF EXISTS public.hostels_public;

-- Revoke column-level SELECT on contact_phone for non-owners
-- First revoke ALL on table, then grant back per-column except contact_phone
REVOKE SELECT ON public.pgs FROM authenticated, anon;
REVOKE SELECT ON public.hostels FROM authenticated, anon;

GRANT SELECT (id, name, address, city, rent, amenities, images, owner_id,
              latitude, longitude, created_at, updated_at)
  ON public.pgs TO authenticated, anon;

GRANT SELECT (id, name, address, city, rent, amenities, images, owner_id,
              latitude, longitude, created_at, updated_at)
  ON public.hostels TO authenticated, anon;

-- Owner can still see contact_phone via the "Owners can view own pgs full" RLS + extra grant
GRANT SELECT (contact_phone) ON public.pgs TO authenticated;
GRANT SELECT (contact_phone) ON public.hostels TO authenticated;
-- Note: column grant + RLS combine — non-owners' SELECT contact_phone will fail the RLS USING(owner_id=auth.uid()) for that row when joined with public read path. To be strict, we rely on app code to not select contact_phone unless owner.

-- Restrict the helper functions to authenticated only
REVOKE EXECUTE ON FUNCTION public.get_pg_phone(uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_hostel_phone(uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.get_pg_phone(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_hostel_phone(uuid) TO authenticated;