
CREATE TABLE public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  library_id uuid NOT NULL,
  name text NOT NULL,
  father_name text,
  mobile text,
  address text,
  class_name text,
  course text,
  college_name text,
  unique_id text NOT NULL DEFAULT 'STU-' || lpad((floor(random() * 999999))::text, 6, '0'),
  status text DEFAULT 'active',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage students" ON public.students FOR ALL TO public
  USING (library_id IN (SELECT get_admin_library_ids(auth.uid())))
  WITH CHECK (library_id IN (SELECT get_admin_library_ids(auth.uid())));
