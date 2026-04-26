ALTER TABLE public.messages ALTER COLUMN library_id DROP NOT NULL;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS hide_address boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS hide_personal_details boolean NOT NULL DEFAULT false;