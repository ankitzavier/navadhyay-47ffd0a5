-- 1) LIBRARIES: remove table-wide SELECT (which overrides column grants) so contact_phone stays private
REVOKE SELECT ON public.libraries FROM anon, authenticated;
GRANT SELECT (
  id, admin_id, name, address, total_seats, pricing_model, hourly_rate, monthly_rate,
  opening_time, closing_time, images, discount_info, created_at, updated_at, business_type,
  google_maps_link, is_verified, logo_url, shifts, pin_code, area, city, description, about,
  amenities, subjects, batches, website, approval_status, rejection_reason, flagged, flag_reason,
  classes, streams, open_time, close_time, is_active, verified_by_admin, google_review_link,
  latitude, longitude, added_by_master
) ON public.libraries TO authenticated;
GRANT ALL ON public.libraries TO service_role;

-- 2) LISTINGS: hide contact/address at the column level; serve them via a checked function
REVOKE SELECT ON public.listings FROM anon, authenticated;
GRANT SELECT (
  id, user_id, type, title, description, price, access_code, city, area, created_at,
  image_url, tags, google_review_link, pin_code, facilities, hide_address, hide_contact,
  approval_status, rejection_reason, flagged, flag_reason, image_urls, sold_at,
  latitude, longitude, views, added_by_master
) ON public.listings TO authenticated;
GRANT ALL ON public.listings TO service_role;

CREATE OR REPLACE FUNCTION public.get_listing_contact(_listing_id uuid)
RETURNS TABLE (contact text, address text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    CASE WHEN l.user_id = auth.uid() OR public.is_master_admin() OR l.hide_contact = false
         THEN l.contact END,
    CASE WHEN l.user_id = auth.uid() OR public.is_master_admin() OR l.hide_address = false
         THEN l.address END
  FROM public.listings l
  WHERE l.id = _listing_id
    AND (
      l.user_id = auth.uid()
      OR public.is_master_admin()
      OR (l.approval_status = 'approved' AND l.flagged = false)
    );
$$;

REVOKE ALL ON FUNCTION public.get_listing_contact(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_listing_contact(uuid) TO authenticated, service_role;

-- 3) HOSTELS / PGS: ensure no table-wide SELECT can leak contact_phone
REVOKE SELECT ON public.hostels FROM anon, authenticated;
REVOKE SELECT ON public.pgs FROM anon, authenticated;
REVOKE SELECT (contact_phone) ON public.hostels FROM anon, authenticated;
REVOKE SELECT (contact_phone) ON public.pgs FROM anon, authenticated;
GRANT ALL ON public.hostels TO service_role;
GRANT ALL ON public.pgs TO service_role;