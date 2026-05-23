
DROP POLICY IF EXISTS "Authenticated can read profiles (filtered via view)" ON public.profiles;
DROP VIEW IF EXISTS public.profiles_public;

CREATE OR REPLACE FUNCTION public.list_public_profiles()
RETURNS TABLE(user_id uuid, display_name text, avatar_url text, username text, is_verified boolean, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT user_id, display_name, avatar_url, username, is_verified, created_at
  FROM public.profiles;
$$;

REVOKE EXECUTE ON FUNCTION public.list_public_profiles() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_public_profiles() TO authenticated;

CREATE VIEW public.profiles_public
WITH (security_invoker = true) AS
SELECT * FROM public.list_public_profiles();

GRANT SELECT ON public.profiles_public TO authenticated;
