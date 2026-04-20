ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS education_level text,
  ADD COLUMN IF NOT EXISTS goals text[] DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS area text,
  ADD COLUMN IF NOT EXISTS wants_growth_help boolean NOT NULL DEFAULT false;