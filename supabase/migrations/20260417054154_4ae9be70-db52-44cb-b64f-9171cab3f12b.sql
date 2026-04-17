-- Update handle_new_user to auto-generate a unique username from display_name / email
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_display_name text;
  v_avatar_url text;
  v_base text;
  v_candidate text;
  v_suffix int := 0;
BEGIN
  v_display_name := COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', '');
  v_avatar_url := COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', '');

  -- Build base from display name, fallback to email local-part, fallback to 'user'
  v_base := lower(regexp_replace(
    COALESCE(NULLIF(v_display_name, ''), split_part(NEW.email, '@', 1), 'user'),
    '[^a-z0-9]+', '', 'g'
  ));
  IF v_base IS NULL OR length(v_base) < 3 THEN
    v_base := 'user' || substr(md5(NEW.id::text), 1, 5);
  END IF;
  IF length(v_base) > 20 THEN
    v_base := substr(v_base, 1, 20);
  END IF;

  -- Find a unique candidate (case-insensitive)
  v_candidate := v_base;
  WHILE EXISTS (SELECT 1 FROM public.profiles WHERE lower(username) = v_candidate) LOOP
    v_suffix := v_suffix + 1;
    v_candidate := v_base || v_suffix::text;
  END LOOP;

  INSERT INTO public.profiles (user_id, display_name, avatar_url, username)
  VALUES (NEW.id, v_display_name, v_avatar_url, v_candidate);

  RETURN NEW;
END;
$function$;

-- Backfill usernames for any existing profiles missing one
DO $$
DECLARE
  r record;
  v_base text;
  v_candidate text;
  v_suffix int;
BEGIN
  FOR r IN SELECT p.user_id, p.display_name, u.email
           FROM public.profiles p
           LEFT JOIN auth.users u ON u.id = p.user_id
           WHERE p.username IS NULL OR p.username = ''
  LOOP
    v_base := lower(regexp_replace(
      COALESCE(NULLIF(r.display_name, ''), split_part(r.email, '@', 1), 'user'),
      '[^a-z0-9]+', '', 'g'
    ));
    IF v_base IS NULL OR length(v_base) < 3 THEN
      v_base := 'user' || substr(md5(r.user_id::text), 1, 5);
    END IF;
    IF length(v_base) > 20 THEN
      v_base := substr(v_base, 1, 20);
    END IF;

    v_suffix := 0;
    v_candidate := v_base;
    WHILE EXISTS (SELECT 1 FROM public.profiles WHERE lower(username) = v_candidate) LOOP
      v_suffix := v_suffix + 1;
      v_candidate := v_base || v_suffix::text;
    END LOOP;

    UPDATE public.profiles SET username = v_candidate WHERE user_id = r.user_id;
  END LOOP;
END $$;