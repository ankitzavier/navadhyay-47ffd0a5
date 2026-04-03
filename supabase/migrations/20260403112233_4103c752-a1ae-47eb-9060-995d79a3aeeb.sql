
-- Hostels table
CREATE TABLE public.hostels (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  address text,
  city text,
  rent numeric DEFAULT 0,
  amenities text[] DEFAULT '{}',
  images text[] DEFAULT '{}',
  contact_phone text,
  owner_id uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.hostels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view hostels" ON public.hostels FOR SELECT TO authenticated USING (true);
CREATE POLICY "Owners can insert own hostels" ON public.hostels FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Owners can update own hostels" ON public.hostels FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Owners can delete own hostels" ON public.hostels FOR DELETE USING (auth.uid() = owner_id);

-- PGs table
CREATE TABLE public.pgs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  address text,
  city text,
  rent numeric DEFAULT 0,
  amenities text[] DEFAULT '{}',
  images text[] DEFAULT '{}',
  contact_phone text,
  owner_id uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.pgs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view pgs" ON public.pgs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Owners can insert own pgs" ON public.pgs FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Owners can update own pgs" ON public.pgs FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Owners can delete own pgs" ON public.pgs FOR DELETE USING (auth.uid() = owner_id);

-- Student memberships table
CREATE TABLE public.student_memberships (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_user_id uuid NOT NULL,
  library_id uuid NOT NULL REFERENCES public.libraries(id) ON DELETE CASCADE,
  unique_code text NOT NULL DEFAULT substr(md5(random()::text), 1, 8),
  status text NOT NULL DEFAULT 'pending',
  subscription_type text NOT NULL DEFAULT 'monthly',
  start_date date,
  end_date date,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(student_user_id, library_id)
);

ALTER TABLE public.student_memberships ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can view own memberships" ON public.student_memberships FOR SELECT TO authenticated USING (auth.uid() = student_user_id);
CREATE POLICY "Students can request memberships" ON public.student_memberships FOR INSERT TO authenticated WITH CHECK (auth.uid() = student_user_id);
CREATE POLICY "Admins can view memberships for their libraries" ON public.student_memberships FOR SELECT TO authenticated USING (library_id IN (SELECT get_admin_library_ids(auth.uid())));
CREATE POLICY "Admins can update memberships for their libraries" ON public.student_memberships FOR UPDATE TO authenticated USING (library_id IN (SELECT get_admin_library_ids(auth.uid())));

-- Enable realtime on seats
ALTER PUBLICATION supabase_realtime ADD TABLE public.seats;

-- Add city to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS city text;
