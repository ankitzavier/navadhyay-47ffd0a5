CREATE OR REPLACE FUNCTION public.count_place_saves(_id uuid)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN EXISTS (
      SELECT 1 FROM public.libraries WHERE id = _id AND admin_id = auth.uid()
      UNION ALL SELECT 1 FROM public.hostels WHERE id = _id AND owner_id = auth.uid()
      UNION ALL SELECT 1 FROM public.pgs WHERE id = _id AND owner_id = auth.uid())
    THEN (SELECT count(*)::int FROM public.saved_items WHERE item_id = _id)
    ELSE 0 END
$$;
REVOKE EXECUTE ON FUNCTION public.count_place_saves(uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.count_place_saves(uuid) TO authenticated;