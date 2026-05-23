-- Allow users to insert their own role (admin OR student).
-- Previous policy only allowed 'student', which silently broke admin role selection.
DROP POLICY IF EXISTS "Users can insert own student role" ON public.user_roles;

CREATE POLICY "Users can insert own role"
ON public.user_roles
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND role IN ('admin'::app_role, 'student'::app_role)
);