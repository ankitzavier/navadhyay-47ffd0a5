
-- 1. Privilege escalation: remove self-assign admin policy.
DROP POLICY IF EXISTS "Users can self-assign admin only if no role exists" ON public.user_roles;

-- 2. Listings hide-flag enforcement via trigger.
CREATE OR REPLACE FUNCTION public.enforce_listing_hide_flags()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF COALESCE(NEW.hide_contact, false) THEN
    NEW.contact := NULL;
  END IF;
  IF COALESCE(NEW.hide_address, false) THEN
    NEW.address := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_listing_hide_flags ON public.listings;
CREATE TRIGGER trg_enforce_listing_hide_flags
BEFORE INSERT OR UPDATE ON public.listings
FOR EACH ROW EXECUTE FUNCTION public.enforce_listing_hide_flags();

-- Backfill: scrub existing rows already marked as hidden.
UPDATE public.listings SET contact = NULL WHERE hide_contact = true AND contact IS NOT NULL;
UPDATE public.listings SET address = NULL WHERE hide_address = true AND address IS NOT NULL;

-- 3. Lock down libraries.contact_phone. Owners/master read via get_library_phone() RPC.
REVOKE SELECT (contact_phone) ON public.libraries FROM PUBLIC, anon, authenticated;
