GRANT SELECT (
  id, name, address, city, rent, amenities, images, owner_id,
  created_at, updated_at, latitude, longitude, added_by_master
) ON public.hostels TO authenticated;

GRANT SELECT (
  id, name, address, city, rent, amenities, images, owner_id,
  created_at, updated_at, latitude, longitude, added_by_master
) ON public.pgs TO authenticated;
