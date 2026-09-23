GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (
  display_name,
  avatar_url,
  city,
  class_name,
  course,
  college_name,
  pin_code,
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
  show_on_leaderboard,
  referred_by
) ON public.profiles TO authenticated;
GRANT INSERT ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;