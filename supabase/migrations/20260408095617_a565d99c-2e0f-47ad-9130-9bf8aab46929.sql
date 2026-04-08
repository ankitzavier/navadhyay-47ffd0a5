ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS pin_code text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS pin_code text;