GRANT EXECUTE ON FUNCTION public.is_master_admin() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_admin_library_ids(uuid) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.list_public_profiles() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_listing_access_code(uuid) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.is_blocked_by(uuid, uuid) TO authenticated, anon;