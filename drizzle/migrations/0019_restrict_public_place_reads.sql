DROP POLICY IF EXISTS "Authenticated read hostels (no phone)" ON public.hostels;
CREATE POLICY "Authenticated read active hostels" ON public.hostels FOR SELECT TO authenticated USING (is_active = true);
DROP POLICY IF EXISTS "Public read pgs basic" ON public.pgs;
CREATE POLICY "Authenticated read active pgs" ON public.pgs FOR SELECT TO authenticated USING (is_active = true);
DROP POLICY IF EXISTS "Students can view libraries" ON public.libraries;
CREATE POLICY "Students can view approved libraries" ON public.libraries FOR SELECT TO authenticated USING (approval_status = 'approved' AND COALESCE(is_active, true) = true);