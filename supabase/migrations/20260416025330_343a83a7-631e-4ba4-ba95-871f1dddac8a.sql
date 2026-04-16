ALTER TABLE public.libraries ADD COLUMN logo_url text;
ALTER TABLE public.libraries ADD COLUMN shifts jsonb DEFAULT '[]'::jsonb;