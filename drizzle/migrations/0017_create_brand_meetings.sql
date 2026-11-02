CREATE TABLE public.brand_meetings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booked_by uuid NOT NULL,
  name text NOT NULL,
  business text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  topic text NOT NULL,
  notes text,
  scheduled_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'scheduled',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.brand_meetings TO authenticated;
GRANT ALL ON public.brand_meetings TO service_role;
ALTER TABLE public.brand_meetings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins book own meetings" ON public.brand_meetings FOR INSERT TO authenticated
  WITH CHECK (booked_by = auth.uid() AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "View own or master" ON public.brand_meetings FOR SELECT TO authenticated
  USING (booked_by = auth.uid() OR public.is_master_admin());
CREATE POLICY "Update own or master" ON public.brand_meetings FOR UPDATE TO authenticated
  USING (booked_by = auth.uid() OR public.is_master_admin())
  WITH CHECK (booked_by = auth.uid() OR public.is_master_admin());
CREATE INDEX brand_meetings_booked_by_idx ON public.brand_meetings(booked_by, scheduled_at DESC);