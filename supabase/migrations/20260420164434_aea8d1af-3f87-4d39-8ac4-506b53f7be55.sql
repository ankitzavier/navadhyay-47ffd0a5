
-- ============ MODERATION COLUMNS ============
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS flagged boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS flag_reason text;

ALTER TABLE public.libraries
  ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS flagged boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS flag_reason text;

-- Existing rows: grandfather them as approved so nothing disappears
UPDATE public.listings  SET approval_status = 'approved' WHERE approval_status = 'pending';
UPDATE public.libraries SET approval_status = 'approved' WHERE approval_status = 'pending';

-- ============ ADMIN STATUS ============
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS admin_status text NOT NULL DEFAULT 'pending';

-- Grandfather existing admins as approved
UPDATE public.profiles p
SET admin_status = 'approved'
WHERE EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = p.user_id AND ur.role = 'admin');

-- ============ APP SETTINGS ============
CREATE TABLE IF NOT EXISTS public.app_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton boolean NOT NULL DEFAULT true UNIQUE,
  admin_access_code text,
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

INSERT INTO public.app_settings (singleton) VALUES (true)
ON CONFLICT (singleton) DO NOTHING;

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read access code presence" ON public.app_settings;
CREATE POLICY "Anyone authenticated can read settings"
  ON public.app_settings FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Master admin manages settings" ON public.app_settings;
CREATE POLICY "Master admin manages settings"
  ON public.app_settings FOR ALL TO authenticated
  USING (is_master_admin()) WITH CHECK (is_master_admin());

-- ============ AUTO-FLAG KEYWORDS ============
CREATE OR REPLACE FUNCTION public.scan_listing_content()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  banned text[] := ARRAY['porn','xxx','escort','call girl','callgirl','alcohol','daru','sharab','weed','ganja','cocaine','heroin','drugs','sex','nude','adult service'];
  haystack text;
  word text;
BEGIN
  haystack := lower(coalesce(NEW.title,'') || ' ' || coalesce(NEW.description,''));
  FOREACH word IN ARRAY banned LOOP
    IF position(word IN haystack) > 0 THEN
      NEW.flagged := true;
      NEW.flag_reason := 'Auto-flagged keyword: ' || word;
      NEW.approval_status := 'pending';
      EXIT;
    END IF;
  END LOOP;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_scan_listings ON public.listings;
CREATE TRIGGER trg_scan_listings
  BEFORE INSERT OR UPDATE OF title, description ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.scan_listing_content();

CREATE OR REPLACE FUNCTION public.scan_library_content()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  banned text[] := ARRAY['porn','xxx','escort','call girl','callgirl','alcohol','daru','sharab','weed','ganja','cocaine','heroin','drugs','sex','nude','adult service'];
  haystack text;
  word text;
BEGIN
  haystack := lower(coalesce(NEW.name,'') || ' ' || coalesce(NEW.description,'') || ' ' || coalesce(NEW.about,''));
  FOREACH word IN ARRAY banned LOOP
    IF position(word IN haystack) > 0 THEN
      NEW.flagged := true;
      NEW.flag_reason := 'Auto-flagged keyword: ' || word;
      NEW.approval_status := 'pending';
      EXIT;
    END IF;
  END LOOP;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_scan_libraries ON public.libraries;
CREATE TRIGGER trg_scan_libraries
  BEFORE INSERT OR UPDATE OF name, description, about ON public.libraries
  FOR EACH ROW EXECUTE FUNCTION public.scan_library_content();
