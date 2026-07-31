-- Restrict public hostel reads to signed-in users and hide owner phone numbers at the column level.
DROP POLICY IF EXISTS "Public read hostels (no phone)" ON public.hostels;

CREATE POLICY "Authenticated read hostels (no phone)"
ON public.hostels FOR SELECT TO authenticated USING (true);

-- Column-level privileges: authenticated may read every column except contact_phone.
REVOKE SELECT ON public.hostels FROM anon;
REVOKE SELECT ON public.hostels FROM authenticated;

DO $$
DECLARE cols text;
BEGIN
  SELECT string_agg(quote_ident(column_name), ', ')
  INTO cols
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'hostels' AND column_name <> 'contact_phone';

  EXECUTE format('GRANT SELECT (%s) ON public.hostels TO authenticated', cols);
END $$;

GRANT INSERT, UPDATE, DELETE ON public.hostels TO authenticated;
GRANT ALL ON public.hostels TO service_role;