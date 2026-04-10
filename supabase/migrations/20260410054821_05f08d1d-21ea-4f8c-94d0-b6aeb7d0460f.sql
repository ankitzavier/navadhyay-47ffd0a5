-- Allow master admin to delete profiles
CREATE POLICY "Master admin can delete profiles"
ON public.profiles FOR DELETE TO authenticated
USING (public.is_master_admin());

-- Allow master admin to delete user roles
CREATE POLICY "Master admin can delete user roles"
ON public.user_roles FOR DELETE TO authenticated
USING (public.is_master_admin());

-- Allow master admin full access to earn_apps
CREATE POLICY "Master admin can manage all earn apps"
ON public.earn_apps FOR ALL TO authenticated
USING (public.is_master_admin())
WITH CHECK (public.is_master_admin());

-- Allow master admin to delete reviews
CREATE POLICY "Master admin can delete reviews"
ON public.earn_app_reviews FOR DELETE TO authenticated
USING (public.is_master_admin());