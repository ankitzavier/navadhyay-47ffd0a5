ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS hide_address boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS hide_contact boolean NOT NULL DEFAULT true;