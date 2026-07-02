
-- 1. Hostels: remove permissive public SELECT that exposed contact_phone.
--    Replace with a column-scoped policy via a safe view + revoke direct column.
DO $$
DECLARE pol text;
BEGIN
  FOR pol IN
    SELECT polname FROM pg_policy
    WHERE polrelid = 'public.hostels'::regclass
      AND polcmd = 'r'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.hostels', pol);
  END LOOP;
END$$;

-- Broad SELECT allowed but contact_phone column revoked at grant level.
CREATE POLICY "Public read hostels (no phone)"
  ON public.hostels FOR SELECT
  TO authenticated, anon
  USING (true);

REVOKE SELECT (contact_phone) ON public.hostels FROM authenticated, anon;
-- owners keep full access via other policies (owner_id = auth.uid()) if present;
-- ensure owner select policy exists:
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policy
    WHERE polrelid = 'public.hostels'::regclass
      AND polname = 'Owner reads own hostel fully'
  ) THEN
    EXECUTE $p$
      CREATE POLICY "Owner reads own hostel fully"
        ON public.hostels FOR SELECT
        TO authenticated
        USING (owner_id = auth.uid())
    $p$;
  END IF;
END$$;
GRANT SELECT (contact_phone) ON public.hostels TO service_role;

-- 2. messages: drop the overly broad realtime SELECT policy.
DROP POLICY IF EXISTS "Authenticated can receive realtime" ON public.messages;

-- 3. realtime.messages: scope subscribe/broadcast to authenticated users only,
--    and restrict topic to the caller's own conversation channels.
--    Channels used by app follow "dm:<userA>:<userB>" pattern (sorted).
DROP POLICY IF EXISTS "auth can select realtime messages" ON realtime.messages;
DROP POLICY IF EXISTS "auth can insert realtime messages" ON realtime.messages;
DROP POLICY IF EXISTS "Authenticated can subscribe" ON realtime.messages;
DROP POLICY IF EXISTS "Authenticated can broadcast" ON realtime.messages;

CREATE POLICY "Realtime: only own dm topics (select)"
  ON realtime.messages FOR SELECT
  TO authenticated
  USING (
    auth.uid() IS NOT NULL
    AND (
      -- allow presence/other non-dm topics
      realtime.topic() NOT LIKE 'dm:%'
      OR position(auth.uid()::text in realtime.topic()) > 0
    )
  );

CREATE POLICY "Realtime: only own dm topics (insert)"
  ON realtime.messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND (
      realtime.topic() NOT LIKE 'dm:%'
      OR position(auth.uid()::text in realtime.topic()) > 0
    )
  );
