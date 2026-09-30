GRANT SELECT ON public.profiles TO authenticated;
GRANT INSERT (user_id, display_name, avatar_url, username) ON public.profiles TO authenticated;
GRANT UPDATE (display_name, avatar_url, username, city, class_name, course, college_name, pin_code, weekly_study_goal, onboarding_complete, education_level, goals, area, wants_growth_help, gender, mohalla, bio, hide_address, hide_personal_details, show_on_leaderboard, study_sessions, updated_at) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;