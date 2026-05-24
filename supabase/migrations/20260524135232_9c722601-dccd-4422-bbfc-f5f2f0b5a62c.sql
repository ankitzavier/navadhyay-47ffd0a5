
-- 1. Restrict library admin access to member profiles (drop overly broad SELECT)
DROP POLICY IF EXISTS "Library admins can view their members' profiles" ON public.profiles;

CREATE OR REPLACE FUNCTION public.get_member_profiles_for_admin(_library_id uuid)
RETURNS TABLE (
  user_id uuid,
  display_name text,
  avatar_url text,
  username text,
  city text,
  class_name text,
  course text,
  college_name text,
  bio text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.user_id, p.display_name, p.avatar_url, p.username,
         p.city, p.class_name, p.course, p.college_name, p.bio
  FROM public.profiles p
  WHERE EXISTS (
    SELECT 1 FROM public.student_memberships sm
    WHERE sm.student_user_id = p.user_id
      AND sm.library_id = _library_id
      AND sm.library_id IN (SELECT public.get_admin_library_ids(auth.uid()))
  );
$$;

-- 2. Allow students to read seats for libraries they're approved members of
CREATE POLICY "Students can view seats of their library"
ON public.seats
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.student_memberships sm
    WHERE sm.student_user_id = auth.uid()
      AND sm.status = 'approved'
      AND sm.library_id = seats.library_id
  )
);

-- 3. Storage: allow library admins to UPDATE (replace) student documents
CREATE POLICY "Admins can update student documents"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'student-documents'
  AND (storage.foldername(name))[1] IN (
    SELECT id::text FROM public.libraries WHERE admin_id = auth.uid()
  )
)
WITH CHECK (
  bucket_id = 'student-documents'
  AND (storage.foldername(name))[1] IN (
    SELECT id::text FROM public.libraries WHERE admin_id = auth.uid()
  )
);
