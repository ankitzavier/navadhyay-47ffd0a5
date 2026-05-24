-- Revoke direct SELECT on contact_phone for non-owners
REVOKE SELECT (contact_phone) ON public.libraries FROM authenticated, anon, public;

-- Re-grant SELECT on all other columns to authenticated (excluding contact_phone)
GRANT SELECT (
  id, admin_id, name, address, total_seats, pricing_model, hourly_rate, monthly_rate,
  opening_time, closing_time, images, discount_info, created_at, updated_at,
  business_type, is_verified, logo_url, shifts, pin_code, area, city, description,
  about, amenities, subjects, batches, website, approval_status, rejection_reason,
  flagged, flag_reason, classes, streams, open_time, close_time, is_active,
  verified_by_admin, google_review_link, google_maps_link, latitude, longitude
) ON public.libraries TO authenticated;

-- Owner-only secure accessor for the phone
CREATE OR REPLACE FUNCTION public.get_library_phone(_library_id uuid)
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT contact_phone FROM public.libraries
  WHERE id = _library_id
    AND (admin_id = auth.uid() OR is_master_admin());
$$;