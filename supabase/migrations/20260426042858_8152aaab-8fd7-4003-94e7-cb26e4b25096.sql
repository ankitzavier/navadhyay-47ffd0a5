-- Master admin needs DELETE on libraries (currently only owner can delete)
CREATE POLICY "Master admin can delete any library"
  ON public.libraries FOR DELETE
  TO authenticated
  USING (public.is_master_admin());

-- Master admin needs INSERT on libraries (so the + wizard can create as master)
CREATE POLICY "Master admin can insert libraries"
  ON public.libraries FOR INSERT
  TO authenticated
  WITH CHECK (public.is_master_admin());

-- Master admin DELETE on user_roles already exists; ensure realtime publication includes user_roles for live admin list
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_roles;