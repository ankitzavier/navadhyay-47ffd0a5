CREATE OR REPLACE FUNCTION public.master_delete_user_profile(_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted_roles integer;
  v_deleted_profiles integer;
BEGIN
  IF NOT public.is_master_admin() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  IF _user_id IS NULL OR _user_id = auth.uid() THEN
    RAISE EXCEPTION 'invalid user';
  END IF;

  DELETE FROM public.user_roles WHERE user_id = _user_id;
  GET DIAGNOSTICS v_deleted_roles = ROW_COUNT;

  DELETE FROM public.profiles WHERE user_id = _user_id;
  GET DIAGNOSTICS v_deleted_profiles = ROW_COUNT;

  IF v_deleted_roles = 0 AND v_deleted_profiles = 0 THEN
    RAISE EXCEPTION 'user not found';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.master_delete_user_profile(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.master_delete_user_profile(uuid) TO authenticated, service_role;