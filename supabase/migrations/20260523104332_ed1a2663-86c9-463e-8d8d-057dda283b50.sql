-- Drop dependent view first, then function, then recreate both
DROP VIEW IF EXISTS public.profiles_public;
DROP FUNCTION IF EXISTS public.list_public_profiles();

CREATE OR REPLACE FUNCTION public.list_public_profiles()
 RETURNS TABLE(user_id uuid, display_name text, avatar_url text, username text, is_verified boolean, created_at timestamp with time zone, study_sessions integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT user_id, display_name, avatar_url, username, is_verified, created_at, COALESCE(study_sessions, 0)::int AS study_sessions
  FROM public.profiles;
$function$;

CREATE VIEW public.profiles_public AS
  SELECT * FROM public.list_public_profiles();

GRANT SELECT ON public.profiles_public TO anon, authenticated;