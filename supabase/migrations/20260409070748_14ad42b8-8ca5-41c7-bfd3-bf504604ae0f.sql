CREATE TABLE public.earn_app_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  app_id uuid NOT NULL REFERENCES public.earn_apps(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  rating integer NOT NULL DEFAULT 5,
  review_text text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.earn_app_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view reviews"
  ON public.earn_app_reviews FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can insert own reviews"
  ON public.earn_app_reviews FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own reviews"
  ON public.earn_app_reviews FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own reviews"
  ON public.earn_app_reviews FOR DELETE TO authenticated USING (auth.uid() = user_id);