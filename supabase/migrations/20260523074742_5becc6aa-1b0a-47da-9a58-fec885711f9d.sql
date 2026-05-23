
DROP POLICY IF EXISTS "Anyone authenticated can read settings" ON public.app_settings;
CREATE POLICY "Master admin can read settings"
ON public.app_settings FOR SELECT TO authenticated
USING (public.is_master_admin());

DROP POLICY IF EXISTS "Users can claim tasks" ON public.micro_tasks;
CREATE POLICY "Users can claim open tasks"
ON public.micro_tasks FOR UPDATE TO authenticated
USING (status = 'open' AND claimed_by IS NULL)
WITH CHECK (claimed_by = auth.uid());

DROP POLICY IF EXISTS "Authenticated can insert notifications" ON public.notifications;
CREATE POLICY "Users can insert own notifications"
ON public.notifications FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own role" ON public.user_roles;
CREATE POLICY "Users can insert own student role"
ON public.user_roles FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id AND role = 'student'::public.app_role);

DROP POLICY IF EXISTS "Public can read invite by code" ON public.workspace_members;
CREATE POLICY "Authenticated can read invite by code"
ON public.workspace_members FOR SELECT TO authenticated
USING (invite_code IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated users can delete their library images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update their library images" ON storage.objects;

CREATE POLICY "Library admins can delete their library images"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'library-images'
  AND (storage.foldername(name))[1] IN (
    SELECT id::text FROM public.libraries WHERE admin_id = auth.uid()
  )
);

CREATE POLICY "Library admins can update their library images"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'library-images'
  AND (storage.foldername(name))[1] IN (
    SELECT id::text FROM public.libraries WHERE admin_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Anyone can view student documents" ON storage.objects;
CREATE POLICY "Library admins can view student documents"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'student-documents'
  AND (
    public.is_master_admin()
    OR (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.libraries WHERE admin_id = auth.uid()
    )
  )
);

REVOKE EXECUTE ON FUNCTION public.is_master_admin() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_blocked_by(uuid, uuid) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_admin_library_ids(uuid) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.generate_member_code(uuid) FROM anon;
