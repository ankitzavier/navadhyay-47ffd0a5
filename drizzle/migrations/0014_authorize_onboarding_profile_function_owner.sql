ALTER FUNCTION public.save_my_onboarding_profile(jsonb) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.save_my_onboarding_profile(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_my_onboarding_profile(jsonb) TO authenticated, service_role;