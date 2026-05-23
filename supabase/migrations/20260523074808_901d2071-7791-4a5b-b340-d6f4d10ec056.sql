
REVOKE EXECUTE ON FUNCTION public.is_master_admin() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_blocked_by(uuid, uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_admin_library_ids(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.generate_member_code(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.scan_listing_content() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.scan_library_content() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;
