
ALTER TABLE public.libraries ADD COLUMN IF NOT EXISTS business_type text NOT NULL DEFAULT 'library';
ALTER TABLE public.libraries ADD COLUMN IF NOT EXISTS google_maps_link text;

CREATE TABLE public.listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type text NOT NULL DEFAULT 'room_rent',
  title text NOT NULL,
  description text,
  price numeric,
  access_code text DEFAULT lpad(floor(random()*999999)::text, 6, '0'),
  contact text,
  city text,
  area text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view listings" ON public.listings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can insert own listings" ON public.listings FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own listings" ON public.listings FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own listings" ON public.listings FOR DELETE TO authenticated USING (auth.uid() = user_id);
