ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS tags text[] DEFAULT '{}';
ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS address text;
ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS google_review_link text;