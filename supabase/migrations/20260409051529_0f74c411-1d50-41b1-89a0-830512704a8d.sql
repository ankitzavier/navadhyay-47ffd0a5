
CREATE TABLE public.earn_apps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  logo_url text,
  description text,
  play_store_link text,
  category text NOT NULL DEFAULT 'browser',
  tags text[] DEFAULT '{}'::text[],
  meta_info text,
  is_active boolean DEFAULT true,
  created_by uuid NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.earn_apps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view active earn apps"
ON public.earn_apps FOR SELECT TO authenticated
USING (is_active = true);

CREATE POLICY "Admins can manage earn apps"
ON public.earn_apps FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_earn_apps_updated_at
BEFORE UPDATE ON public.earn_apps
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
