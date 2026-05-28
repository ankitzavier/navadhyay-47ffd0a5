CREATE TABLE public.user_timer_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  mode text NOT NULL CHECK (mode IN ('study','work')),
  focus_minutes integer NOT NULL DEFAULT 25,
  break_minutes integer NOT NULL DEFAULT 5,
  cycles integer NOT NULL DEFAULT 4,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, mode)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_timer_settings TO authenticated;
GRANT ALL ON public.user_timer_settings TO service_role;

ALTER TABLE public.user_timer_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own timer settings"
ON public.user_timer_settings
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS show_on_leaderboard boolean NOT NULL DEFAULT true;