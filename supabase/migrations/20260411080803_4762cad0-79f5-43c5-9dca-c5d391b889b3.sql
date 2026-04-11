
CREATE TABLE public.study_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  date date NOT NULL DEFAULT CURRENT_DATE,
  hours numeric NOT NULL DEFAULT 0,
  subject text,
  notes text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, date)
);

ALTER TABLE public.study_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can view own study logs"
ON public.study_logs FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Students can insert own study logs"
ON public.study_logs FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Students can update own study logs"
ON public.study_logs FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Students can delete own study logs"
ON public.study_logs FOR DELETE
TO authenticated
USING (auth.uid() = user_id);
