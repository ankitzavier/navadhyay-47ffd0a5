-- Verified trust badge column on profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_verified boolean DEFAULT false;

-- Coaching wizard new fields on libraries
ALTER TABLE public.libraries
  ADD COLUMN IF NOT EXISTS classes text[],
  ADD COLUMN IF NOT EXISTS streams text[],
  ADD COLUMN IF NOT EXISTS open_time text,
  ADD COLUMN IF NOT EXISTS close_time text,
  ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS verified_by_admin boolean DEFAULT false;

-- Auto-approve safe content; the scan triggers will still flip flagged rows to 'pending'
ALTER TABLE public.listings ALTER COLUMN approval_status SET DEFAULT 'approved';
ALTER TABLE public.libraries ALTER COLUMN approval_status SET DEFAULT 'approved';