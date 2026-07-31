CREATE OR REPLACE FUNCTION public.search_public_discovery(_q text, _limit int DEFAULT 6)
RETURNS TABLE (
  kind text,
  id uuid,
  title text,
  subtitle text,
  city text,
  pin_code text,
  price numeric,
  image text,
  is_verified boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH q AS (SELECT coalesce(nullif(trim(_q), ''), '') AS t)
  SELECT * FROM (
    SELECT 'listing'::text AS kind,
           l.id,
           l.title,
           coalesce(l.type, '')::text AS subtitle,
           l.city,
           l.pin_code,
           l.price::numeric,
           coalesce(l.image_url, (l.image_urls)[1]) AS image,
           false AS is_verified
    FROM public.listings l, q
    WHERE coalesce(l.approval_status, 'approved') = 'approved'
      AND coalesce(l.flagged, false) = false
      AND (q.t = '' OR l.title ILIKE '%' || q.t || '%' OR coalesce(l.description,'') ILIKE '%' || q.t || '%'
           OR coalesce(l.city,'') ILIKE '%' || q.t || '%' OR coalesce(l.pin_code,'') ILIKE '%' || q.t || '%'
           OR coalesce(l.type,'') ILIKE '%' || q.t || '%')

    UNION ALL

    SELECT 'library'::text,
           lb.id,
           lb.name,
           coalesce(lb.business_type, 'library')::text,
           lb.city,
           lb.pin_code,
           lb.monthly_rate::numeric,
           (lb.images)[1],
           coalesce(lb.is_verified, false)
    FROM public.libraries lb, q
    WHERE coalesce(lb.approval_status, 'approved') = 'approved'
      AND coalesce(lb.flagged, false) = false
      AND (q.t = '' OR lb.name ILIKE '%' || q.t || '%' OR coalesce(lb.city,'') ILIKE '%' || q.t || '%'
           OR coalesce(lb.pin_code,'') ILIKE '%' || q.t || '%' OR coalesce(lb.area,'') ILIKE '%' || q.t || '%'
           OR coalesce(lb.business_type,'') ILIKE '%' || q.t || '%')

    UNION ALL

    SELECT 'hostel'::text, h.id, h.name, 'hostel'::text, h.city, NULL::text, h.rent::numeric, (h.images)[1], false
    FROM public.hostels h, q
    WHERE q.t = '' OR h.name ILIKE '%' || q.t || '%' OR coalesce(h.city,'') ILIKE '%' || q.t || '%'

    UNION ALL

    SELECT 'pg'::text, p.id, p.name, 'pg'::text, p.city, NULL::text, p.rent::numeric, (p.images)[1], false
    FROM public.pgs p, q
    WHERE q.t = '' OR p.name ILIKE '%' || q.t || '%' OR coalesce(p.city,'') ILIKE '%' || q.t || '%'
  ) s
  ORDER BY s.is_verified DESC, (s.image IS NOT NULL) DESC
  LIMIT greatest(1, least(coalesce(_limit, 6), 24));
$$;

REVOKE ALL ON FUNCTION public.search_public_discovery(text, int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_public_discovery(text, int) TO anon, authenticated, service_role;