
ALTER TABLE public.libraries ADD COLUMN IF NOT EXISTS added_by_master boolean NOT NULL DEFAULT false;
ALTER TABLE public.hostels   ADD COLUMN IF NOT EXISTS added_by_master boolean NOT NULL DEFAULT false;
ALTER TABLE public.pgs       ADD COLUMN IF NOT EXISTS added_by_master boolean NOT NULL DEFAULT false;
ALTER TABLE public.listings  ADD COLUMN IF NOT EXISTS added_by_master boolean NOT NULL DEFAULT false;

-- Backfill: items currently owned by the master admin email
DO $$
DECLARE
  master_id uuid;
BEGIN
  SELECT id INTO master_id FROM auth.users WHERE email = 'ankitzavier@gmail.com' LIMIT 1;
  IF master_id IS NOT NULL THEN
    UPDATE public.libraries SET added_by_master = true WHERE admin_id = master_id;
    UPDATE public.hostels   SET added_by_master = true WHERE owner_id = master_id;
    UPDATE public.pgs       SET added_by_master = true WHERE owner_id = master_id;
    UPDATE public.listings  SET added_by_master = true WHERE user_id  = master_id;
  END IF;
END $$;
