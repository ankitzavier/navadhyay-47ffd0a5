
-- 1. Lock down profiles: restrict full-row SELECT to owner + master admin.
-- Public/safe fields stay reachable through the existing profiles_public view.
DROP POLICY IF EXISTS "Authenticated can view public profile fields" ON public.profiles;

CREATE POLICY "Master admin can view all profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.is_master_admin());

-- Recreate profiles_public as a SECURITY DEFINER view (security_invoker=off)
-- so the safe public columns remain queryable by any authenticated user even
-- though the base table now blocks cross-user SELECTs.
DROP VIEW IF EXISTS public.profiles_public;
CREATE VIEW public.profiles_public
WITH (security_invoker=off) AS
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

-- 2. workspace_members: stop exposing accept_token / invite_code to invitees
-- via the by-email SELECT policy. The accept-by-email UPDATE policy is kept
-- so email-based invite acceptance still works.
DROP POLICY IF EXISTS "Invitees by email can view their invite" ON public.workspace_members;
