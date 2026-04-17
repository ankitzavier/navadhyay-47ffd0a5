-- 1. Add username to profiles (Instagram-style universal handle)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS username text;

-- Backfill existing profiles with a unique-ish handle
UPDATE public.profiles
SET username = 'user_' || substr(md5(user_id::text || random()::text), 1, 8)
WHERE username IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_unique_idx ON public.profiles (lower(username));

-- 2. Add shift_name to members (admin-side assignment)
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS shift_name text;

-- 3. Add shift_name to student_memberships (student picks shift on request)
ALTER TABLE public.student_memberships ADD COLUMN IF NOT EXISTS shift_name text;

-- 4. Seat assignments (multi-student per seat across shifts)
CREATE TABLE IF NOT EXISTS public.seat_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seat_id uuid NOT NULL,
  library_id uuid NOT NULL,
  member_id uuid NOT NULL,
  shift_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.seat_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage own seat assignments" ON public.seat_assignments;
CREATE POLICY "Admins manage own seat assignments"
  ON public.seat_assignments
  FOR ALL
  USING (library_id IN (SELECT get_admin_library_ids(auth.uid())))
  WITH CHECK (library_id IN (SELECT get_admin_library_ids(auth.uid())));

CREATE INDEX IF NOT EXISTS seat_assignments_seat_idx ON public.seat_assignments (seat_id);
CREATE INDEX IF NOT EXISTS seat_assignments_library_idx ON public.seat_assignments (library_id);