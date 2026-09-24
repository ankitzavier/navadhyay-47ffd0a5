ALTER TABLE public.hostels ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;
ALTER TABLE public.pgs ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;
ALTER TABLE public.hostels ADD COLUMN IF NOT EXISTS views integer NOT NULL DEFAULT 0;
ALTER TABLE public.pgs ADD COLUMN IF NOT EXISTS views integer NOT NULL DEFAULT 0;
ALTER TABLE public.libraries ADD COLUMN IF NOT EXISTS views integer NOT NULL DEFAULT 0;
GRANT SELECT (is_active, views) ON public.hostels TO authenticated, anon;
GRANT SELECT (is_active, views) ON public.pgs TO authenticated, anon;
GRANT SELECT (views) ON public.libraries TO authenticated, anon;

CREATE OR REPLACE FUNCTION public.increment_place_views(_kind text, _id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _kind = 'library' THEN UPDATE public.libraries SET views = views + 1 WHERE id = _id;
  ELSIF _kind = 'hostel' THEN UPDATE public.hostels SET views = views + 1 WHERE id = _id;
  ELSIF _kind = 'pg' THEN UPDATE public.pgs SET views = views + 1 WHERE id = _id;
  END IF;
END $$;
GRANT EXECUTE ON FUNCTION public.increment_place_views(text, uuid) TO authenticated, anon;