
-- Restrict earn_apps management to master admin only (prevent privilege escalation
-- via self-assigned admin role)
DROP POLICY IF EXISTS "Admins can manage earn apps" ON public.earn_apps;

-- Allow students to read their own documents in the student-documents bucket.
-- Convention: objects are stored under a top-level folder equal to the user's auth uid.
CREATE POLICY "Students can read own documents"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'student-documents'
  AND auth.uid()::text = (storage.foldername(name))[1]
);
