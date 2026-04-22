-- Google review link on libraries (parity with listings)
ALTER TABLE public.libraries ADD COLUMN IF NOT EXISTS google_review_link text;

-- Default new admins to "approved" so they reach the dashboard immediately
ALTER TABLE public.profiles ALTER COLUMN admin_status SET DEFAULT 'approved';

-- Backfill existing pending admins (verification stays opt-in via is_verified)
UPDATE public.profiles SET admin_status = 'approved' WHERE admin_status = 'pending';