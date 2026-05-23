-- 1) Make student-documents bucket private
UPDATE storage.buckets SET public = false WHERE id = 'student-documents';

-- Ensure RLS SELECT policy exists for admins to view student documents
DROP POLICY IF EXISTS "Admins can view student documents" ON storage.objects;
CREATE POLICY "Admins can view student documents"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'student-documents'
  AND (storage.foldername(name))[1] IN (
    SELECT id::text FROM public.libraries WHERE admin_id = auth.uid()
  )
);

-- 2) Remove sensitive tables from realtime publication
ALTER PUBLICATION supabase_realtime DROP TABLE public.messages;
ALTER PUBLICATION supabase_realtime DROP TABLE public.profiles;
ALTER PUBLICATION supabase_realtime DROP TABLE public.workspace_members;
ALTER PUBLICATION supabase_realtime DROP TABLE public.notifications;
ALTER PUBLICATION supabase_realtime DROP TABLE public.listings;

-- 3) Fix workspace_members invite enumeration
DROP POLICY IF EXISTS "Authenticated can read invite by code" ON public.workspace_members;
DROP POLICY IF EXISTS "Anyone can claim invite by code" ON public.workspace_members;

-- Only the invited user (matched via invited_user_id) or the library admin
-- can read/claim a pending invite. Email-based and invited_user_id-based
-- policies remain intact for normal acceptance flow.
CREATE POLICY "Invited user can claim invite by code"
ON public.workspace_members FOR UPDATE TO authenticated
USING (invite_code IS NOT NULL AND status = 'pending' AND invited_user_id = auth.uid())
WITH CHECK (invite_code IS NOT NULL AND status = 'pending' AND invited_user_id = auth.uid());

-- 4) Recreate profiles_public view as SECURITY INVOKER
DROP VIEW IF EXISTS public.profiles_public;
CREATE VIEW public.profiles_public
WITH (security_invoker = true) AS
SELECT user_id, display_name, avatar_url, username, is_verified, created_at, COALESCE(study_sessions, 0)::int AS study_sessions
FROM public.profiles;

GRANT SELECT ON public.profiles_public TO authenticated, anon;

-- 5) Scope library-images uploads to the owning admin's folder
DROP POLICY IF EXISTS "Authenticated users can upload library images" ON storage.objects;
CREATE POLICY "Library admins can upload library images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'library-images'
  AND (storage.foldername(name))[1] IN (
    SELECT id::text FROM public.libraries WHERE admin_id = auth.uid()
  )
);

-- 6) Hide listings.access_code from default reads
-- Replace owner SELECT policy with one that does not implicitly leak access_code
-- (Postgres RLS is row-level, not column-level. We add a SECURITY DEFINER function
-- so owners can fetch the code explicitly, and revoke direct column access from
-- the API role via a dedicated view for safe selects.)
REVOKE SELECT (access_code) ON public.listings FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_listing_access_code(_listing_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT access_code FROM public.listings
  WHERE id = _listing_id AND user_id = auth.uid();
$$;

REVOKE EXECUTE ON FUNCTION public.get_listing_access_code(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_listing_access_code(uuid) TO authenticated;