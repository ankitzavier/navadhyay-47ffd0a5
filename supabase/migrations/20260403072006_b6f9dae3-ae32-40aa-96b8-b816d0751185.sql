
-- Create libraries table
CREATE TABLE public.libraries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  address TEXT,
  total_seats INTEGER NOT NULL DEFAULT 10,
  pricing_model TEXT NOT NULL DEFAULT 'monthly' CHECK (pricing_model IN ('hourly', 'monthly', 'both')),
  hourly_rate NUMERIC(10,2) DEFAULT 0,
  monthly_rate NUMERIC(10,2) DEFAULT 0,
  opening_time TIME DEFAULT '06:00',
  closing_time TIME DEFAULT '22:00',
  images TEXT[] DEFAULT '{}',
  discount_info JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.libraries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view their own libraries" ON public.libraries FOR SELECT USING (auth.uid() = admin_id);
CREATE POLICY "Admins can create their own libraries" ON public.libraries FOR INSERT WITH CHECK (auth.uid() = admin_id);
CREATE POLICY "Admins can update their own libraries" ON public.libraries FOR UPDATE USING (auth.uid() = admin_id);
CREATE POLICY "Admins can delete their own libraries" ON public.libraries FOR DELETE USING (auth.uid() = admin_id);

-- Create members table
CREATE TABLE public.members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  library_id UUID NOT NULL REFERENCES public.libraries(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  subscription_type TEXT NOT NULL DEFAULT 'monthly' CHECK (subscription_type IN ('daily', 'monthly')),
  unique_code TEXT NOT NULL UNIQUE DEFAULT substr(md5(random()::text), 1, 8),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'expired')),
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  subscription_end DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;

-- Security definer function to get admin's library IDs
CREATE OR REPLACE FUNCTION public.get_admin_library_ids(_admin_id UUID)
RETURNS SETOF UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.libraries WHERE admin_id = _admin_id;
$$;

CREATE POLICY "Admins can view members of their libraries" ON public.members FOR SELECT USING (library_id IN (SELECT public.get_admin_library_ids(auth.uid())));
CREATE POLICY "Admins can create members in their libraries" ON public.members FOR INSERT WITH CHECK (library_id IN (SELECT public.get_admin_library_ids(auth.uid())));
CREATE POLICY "Admins can update members in their libraries" ON public.members FOR UPDATE USING (library_id IN (SELECT public.get_admin_library_ids(auth.uid())));
CREATE POLICY "Admins can delete members in their libraries" ON public.members FOR DELETE USING (library_id IN (SELECT public.get_admin_library_ids(auth.uid())));

-- Create attendance_logs table
CREATE TABLE public.attendance_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  library_id UUID NOT NULL REFERENCES public.libraries(id) ON DELETE CASCADE,
  entry_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  exit_time TIMESTAMP WITH TIME ZONE,
  duration_minutes INTEGER,
  seat_number INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.attendance_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view attendance of their libraries" ON public.attendance_logs FOR SELECT USING (library_id IN (SELECT public.get_admin_library_ids(auth.uid())));
CREATE POLICY "Admins can create attendance in their libraries" ON public.attendance_logs FOR INSERT WITH CHECK (library_id IN (SELECT public.get_admin_library_ids(auth.uid())));
CREATE POLICY "Admins can update attendance in their libraries" ON public.attendance_logs FOR UPDATE USING (library_id IN (SELECT public.get_admin_library_ids(auth.uid())));

-- Create seats table
CREATE TABLE public.seats (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  library_id UUID NOT NULL REFERENCES public.libraries(id) ON DELETE CASCADE,
  seat_number INTEGER NOT NULL,
  is_occupied BOOLEAN NOT NULL DEFAULT false,
  current_member_id UUID REFERENCES public.members(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(library_id, seat_number)
);

ALTER TABLE public.seats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view seats of their libraries" ON public.seats FOR SELECT USING (library_id IN (SELECT public.get_admin_library_ids(auth.uid())));
CREATE POLICY "Admins can create seats in their libraries" ON public.seats FOR INSERT WITH CHECK (library_id IN (SELECT public.get_admin_library_ids(auth.uid())));
CREATE POLICY "Admins can update seats in their libraries" ON public.seats FOR UPDATE USING (library_id IN (SELECT public.get_admin_library_ids(auth.uid())));
CREATE POLICY "Admins can delete seats in their libraries" ON public.seats FOR DELETE USING (library_id IN (SELECT public.get_admin_library_ids(auth.uid())));

-- Create billing_records table
CREATE TABLE public.billing_records (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  library_id UUID NOT NULL REFERENCES public.libraries(id) ON DELETE CASCADE,
  amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  billing_type TEXT NOT NULL DEFAULT 'subscription' CHECK (billing_type IN ('hourly', 'subscription', 'penalty')),
  period_start DATE,
  period_end DATE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'overdue')),
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.billing_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view billing of their libraries" ON public.billing_records FOR SELECT USING (library_id IN (SELECT public.get_admin_library_ids(auth.uid())));
CREATE POLICY "Admins can create billing in their libraries" ON public.billing_records FOR INSERT WITH CHECK (library_id IN (SELECT public.get_admin_library_ids(auth.uid())));
CREATE POLICY "Admins can update billing in their libraries" ON public.billing_records FOR UPDATE USING (library_id IN (SELECT public.get_admin_library_ids(auth.uid())));

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_libraries_updated_at BEFORE UPDATE ON public.libraries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_members_updated_at BEFORE UPDATE ON public.members FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_seats_updated_at BEFORE UPDATE ON public.seats FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_billing_records_updated_at BEFORE UPDATE ON public.billing_records FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create storage bucket for library images
INSERT INTO storage.buckets (id, name, public) VALUES ('library-images', 'library-images', true);

CREATE POLICY "Library images are publicly accessible" ON storage.objects FOR SELECT USING (bucket_id = 'library-images');
CREATE POLICY "Authenticated users can upload library images" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'library-images' AND auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can update their library images" ON storage.objects FOR UPDATE USING (bucket_id = 'library-images' AND auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can delete their library images" ON storage.objects FOR DELETE USING (bucket_id = 'library-images' AND auth.role() = 'authenticated');
