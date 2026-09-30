DROP POLICY "Anyone authenticated can view reviews" ON public.reviews;
CREATE POLICY "Published library reviews and own reviews" ON public.reviews FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_master_admin() OR EXISTS (SELECT 1 FROM public.libraries l WHERE l.id = library_id AND l.approval_status = 'approved' AND COALESCE(l.is_active, true)));

DROP POLICY "Anyone authenticated can view reviews" ON public.earn_app_reviews;
CREATE POLICY "Active earning app reviews and own reviews" ON public.earn_app_reviews FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_master_admin() OR EXISTS (SELECT 1 FROM public.earn_apps a WHERE a.id = app_id AND a.is_active = true));

DROP POLICY "Anyone authenticated can view communities" ON public.communities;
CREATE POLICY "Owners can read their communities" ON public.communities FOR SELECT TO authenticated USING (auth.uid() = owner_id OR public.is_master_admin());

CREATE OR REPLACE FUNCTION public.discover_communities(_limit integer DEFAULT 50)
RETURNS TABLE(id uuid, name text, description text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT c.id, c.name, c.description, c.created_at
  FROM public.communities c
  WHERE c.name IS NOT NULL AND length(btrim(c.name)) > 0
  ORDER BY c.created_at DESC
  LIMIT LEAST(GREATEST(COALESCE(_limit, 50), 1), 100)
$$;
REVOKE ALL ON FUNCTION public.discover_communities(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.discover_communities(integer) TO authenticated;