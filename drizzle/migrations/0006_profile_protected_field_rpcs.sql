CREATE OR REPLACE FUNCTION public.master_set_profile_blocked(_user_id uuid, _blocked boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_master_admin() THEN RAISE EXCEPTION 'not authorized'; END IF;
  UPDATE public.profiles SET is_blocked = _blocked, updated_at = now() WHERE user_id = _user_id;
END $$;

CREATE OR REPLACE FUNCTION public.master_decide_admin(_user_id uuid, _status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_master_admin() THEN RAISE EXCEPTION 'not authorized'; END IF;
  IF _status NOT IN ('approved','rejected') THEN RAISE EXCEPTION 'invalid status'; END IF;
  UPDATE public.profiles SET admin_status = _status, is_verified = (_status = 'approved'), updated_at = now() WHERE user_id = _user_id;
END $$;

CREATE OR REPLACE FUNCTION public.approve_own_admin_status()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'not authorized'; END IF;
  UPDATE public.profiles SET admin_status = 'approved', updated_at = now()
  WHERE user_id = auth.uid() AND admin_status IS DISTINCT FROM 'rejected';
END $$;

CREATE OR REPLACE FUNCTION public.apply_referral_code(_code text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _referrer uuid; _updated int;
BEGIN
  IF auth.uid() IS NULL OR _code IS NULL THEN RETURN false; END IF;
  SELECT user_id INTO _referrer FROM public.profiles WHERE referral_code = _code;
  IF _referrer IS NULL OR _referrer = auth.uid() THEN RETURN false; END IF;
  UPDATE public.profiles SET referred_by = _code WHERE user_id = auth.uid() AND referred_by IS NULL;
  GET DIAGNOSTICS _updated = ROW_COUNT;
  IF _updated = 0 THEN RETURN false; END IF;
  UPDATE public.profiles SET referral_count = COALESCE(referral_count,0) + 1 WHERE user_id = _referrer;
  RETURN true;
END $$;

REVOKE ALL ON FUNCTION public.master_set_profile_blocked(uuid, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.master_decide_admin(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.approve_own_admin_status() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.apply_referral_code(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.master_set_profile_blocked(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.master_decide_admin(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.approve_own_admin_status() TO authenticated;
GRANT EXECUTE ON FUNCTION public.apply_referral_code(text) TO authenticated;