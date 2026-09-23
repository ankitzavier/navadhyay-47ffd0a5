REVOKE ALL PRIVILEGES ON public.profiles FROM anon;
REVOKE ALL PRIVILEGES ON public.profiles FROM authenticated;
GRANT SELECT, INSERT ON public.profiles TO authenticated;
GRANT UPDATE (
  display_name,
  avatar_url,
  city,
  class_name,
  course,
  college_name,
  pin_code,
  referred_by,
  weekly_study_goal,
  onboarding_complete,
  username,
  education_level,
  goals,
  area,
  wants_growth_help,
  study_sessions,
  gender,
  mohalla,
  bio,
  hide_address,
  hide_personal_details,
  show_on_leaderboard
) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;