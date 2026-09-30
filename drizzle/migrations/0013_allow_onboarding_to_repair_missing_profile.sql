CREATE OR REPLACE FUNCTION public.save_my_onboarding_profile(_profile jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_username text;
  v_updated integer;
  v_allowed_keys constant text[] := ARRAY[
    'display_name', 'username', 'education_level', 'goals', 'gender',
    'class_name', 'course', 'college_name', 'city', 'pin_code',
    'mohalla', 'area', 'onboarding_complete'
  ];
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in is required';
  END IF;

  IF _profile IS NULL OR jsonb_typeof(_profile) <> 'object' THEN
    RAISE EXCEPTION 'Invalid profile details';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_object_keys(_profile) AS supplied(key)
    WHERE NOT (supplied.key = ANY (v_allowed_keys))
  ) THEN
    RAISE EXCEPTION 'Unsupported profile field';
  END IF;

  IF _profile ? 'username' THEN
    v_username := NULLIF(lower(btrim(_profile->>'username')), '');
    IF v_username IS NOT NULL AND v_username !~ '^[a-z0-9_]{3,20}$' THEN
      RAISE EXCEPTION 'Username must be 3-20 letters, numbers, or underscores';
    END IF;
    IF v_username IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE lower(username) = v_username AND user_id <> auth.uid()
    ) THEN
      RAISE EXCEPTION 'Username is already taken';
    END IF;
  END IF;

  UPDATE public.profiles
  SET
    display_name = CASE WHEN _profile ? 'display_name' THEN NULLIF(btrim(_profile->>'display_name'), '') ELSE display_name END,
    username = CASE WHEN _profile ? 'username' THEN v_username ELSE username END,
    education_level = CASE WHEN _profile ? 'education_level' THEN NULLIF(_profile->>'education_level', '') ELSE education_level END,
    goals = CASE WHEN _profile ? 'goals' THEN ARRAY(SELECT jsonb_array_elements_text(COALESCE(_profile->'goals', '[]'::jsonb))) ELSE goals END,
    gender = CASE WHEN _profile ? 'gender' THEN NULLIF(_profile->>'gender', '') ELSE gender END,
    class_name = CASE WHEN _profile ? 'class_name' THEN NULLIF(btrim(_profile->>'class_name'), '') ELSE class_name END,
    course = CASE WHEN _profile ? 'course' THEN NULLIF(btrim(_profile->>'course'), '') ELSE course END,
    college_name = CASE WHEN _profile ? 'college_name' THEN NULLIF(btrim(_profile->>'college_name'), '') ELSE college_name END,
    city = CASE WHEN _profile ? 'city' THEN NULLIF(btrim(_profile->>'city'), '') ELSE city END,
    pin_code = CASE WHEN _profile ? 'pin_code' THEN NULLIF(btrim(_profile->>'pin_code'), '') ELSE pin_code END,
    mohalla = CASE WHEN _profile ? 'mohalla' THEN NULLIF(btrim(_profile->>'mohalla'), '') ELSE mohalla END,
    area = CASE WHEN _profile ? 'area' THEN NULLIF(btrim(_profile->>'area'), '') ELSE area END,
    onboarding_complete = CASE WHEN _profile ? 'onboarding_complete' THEN COALESCE((_profile->>'onboarding_complete')::boolean, false) ELSE onboarding_complete END,
    updated_at = now()
  WHERE user_id = auth.uid();

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  IF v_updated = 0 THEN
    INSERT INTO public.profiles (
      user_id, display_name, username, education_level, goals, gender,
      class_name, course, college_name, city, pin_code, mohalla, area,
      onboarding_complete
    ) VALUES (
      auth.uid(), COALESCE(NULLIF(btrim(_profile->>'display_name'), ''), 'Student'), v_username,
      NULLIF(_profile->>'education_level', ''),
      ARRAY(SELECT jsonb_array_elements_text(COALESCE(_profile->'goals', '[]'::jsonb))),
      NULLIF(_profile->>'gender', ''), NULLIF(btrim(_profile->>'class_name'), ''),
      NULLIF(btrim(_profile->>'course'), ''), NULLIF(btrim(_profile->>'college_name'), ''),
      NULLIF(btrim(_profile->>'city'), ''), NULLIF(btrim(_profile->>'pin_code'), ''),
      NULLIF(btrim(_profile->>'mohalla'), ''), NULLIF(btrim(_profile->>'area'), ''),
      COALESCE((_profile->>'onboarding_complete')::boolean, false)
    );
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.save_my_onboarding_profile(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_my_onboarding_profile(jsonb) TO authenticated, service_role;