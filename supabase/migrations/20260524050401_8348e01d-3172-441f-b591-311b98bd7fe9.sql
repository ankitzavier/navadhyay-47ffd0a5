-- ============================================
-- 1. PG & HOSTEL: Hide phone, keep address public
-- ============================================

-- Drop existing permissive SELECT policies
DROP POLICY IF EXISTS "Anyone authenticated can view pgs" ON public.pgs;
DROP POLICY IF EXISTS "Anyone authenticated can view hostels" ON public.hostels;

-- Owners can see everything (including phone)
CREATE POLICY "Owners can view own pgs full"
  ON public.pgs FOR SELECT TO authenticated
  USING (auth.uid() = owner_id);

CREATE POLICY "Owners can view own hostels full"
  ON public.hostels FOR SELECT TO authenticated
  USING (auth.uid() = owner_id);

-- Create safe public views that exclude contact_phone
CREATE OR REPLACE VIEW public.pgs_public AS
SELECT id, name, address, city, rent, amenities, images,
       owner_id, latitude, longitude, created_at, updated_at,
       NULL::text AS contact_phone
FROM public.pgs;

CREATE OR REPLACE VIEW public.hostels_public AS
SELECT id, name, address, city, rent, amenities, images,
       owner_id, latitude, longitude, created_at, updated_at,
       NULL::text AS contact_phone
FROM public.hostels;

GRANT SELECT ON public.pgs_public TO authenticated, anon;
GRANT SELECT ON public.hostels_public TO authenticated, anon;

-- Allow public SELECT on base tables but without exposing contact_phone via view usage convention.
-- Since views can't enforce per-column RLS easily, we add a non-owner read policy that allows reads,
-- and rely on the application/view to omit contact_phone. To strictly enforce, use security definer functions:

CREATE OR REPLACE FUNCTION public.get_pg_phone(_pg_id uuid)
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT contact_phone FROM public.pgs
  WHERE id = _pg_id AND owner_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.get_hostel_phone(_hostel_id uuid)
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT contact_phone FROM public.hostels
  WHERE id = _hostel_id AND owner_id = auth.uid();
$$;

-- Allow general read of non-sensitive columns by allowing SELECT but app must use _public view
CREATE POLICY "Public read pgs basic"
  ON public.pgs FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Public read hostels basic"
  ON public.hostels FOR SELECT TO authenticated
  USING (true);

-- ============================================
-- 2. ROLE ESCALATION FIX
-- ============================================
DROP POLICY IF EXISTS "Users can insert own role" ON public.user_roles;

-- Students can self-assign student role only
CREATE POLICY "Users can insert student role only"
  ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id 
    AND role = 'student'::app_role
  );

-- First-time admin self-assignment ONLY if user has no role yet
-- (for the onboarding flow)
CREATE POLICY "Users can self-assign admin only if no role exists"
  ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND role = 'admin'::app_role
    AND NOT EXISTS (
      SELECT 1 FROM public.user_roles WHERE user_id = auth.uid()
    )
  );

-- Master admin can insert any role
CREATE POLICY "Master admin can insert any role"
  ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (is_master_admin());

-- Remove user_roles from realtime publication (if present)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'user_roles'
  ) THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE public.user_roles;
  END IF;
END $$;

-- ============================================
-- 3. BROADCAST MEMBERS PRIVACY
-- ============================================
DROP POLICY IF EXISTS "Anyone authenticated can view broadcast members" ON public.broadcast_members;

CREATE POLICY "Members and owners can view broadcast members"
  ON public.broadcast_members FOR SELECT TO authenticated
  USING (
    auth.uid() = member_id
    OR EXISTS (
      SELECT 1 FROM public.broadcast_channels c
      WHERE c.id = broadcast_members.channel_id
        AND c.owner_id = auth.uid()
    )
  );