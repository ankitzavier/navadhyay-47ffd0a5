CREATE TABLE public.feature_interest (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  feature_slug text NOT NULL,
  notified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, feature_slug)
);
GRANT SELECT, INSERT, DELETE ON public.feature_interest TO authenticated;
GRANT ALL ON public.feature_interest TO service_role;
ALTER TABLE public.feature_interest ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own interest read" ON public.feature_interest FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_master_admin());
CREATE POLICY "Own interest add" ON public.feature_interest FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND feature_slug IN ('promotion','smart-attendance','marketing'));
CREATE POLICY "Own interest remove" ON public.feature_interest FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.feature_interest_confirm() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (NEW.user_id, '🔔 Aap list mein ho', 'Feature launch hote hi aapko yahin bataayenge.', 'feature');
  RETURN NEW;
END $$;
CREATE TRIGGER feature_interest_confirm AFTER INSERT ON public.feature_interest FOR EACH ROW EXECUTE FUNCTION public.feature_interest_confirm();

CREATE OR REPLACE FUNCTION public.master_launch_feature(_slug text, _title text) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  IF NOT public.is_master_admin() THEN RAISE EXCEPTION 'Not allowed'; END IF;
  INSERT INTO public.notifications (user_id, title, message, type)
  SELECT user_id, '🚀 ' || _title || ' ab live hai', 'Jo feature aapne maanga tha, wo ab use kar sakte ho.', 'feature'
  FROM public.feature_interest WHERE feature_slug = _slug AND notified_at IS NULL;
  GET DIAGNOSTICS n = ROW_COUNT;
  UPDATE public.feature_interest SET notified_at = now() WHERE feature_slug = _slug AND notified_at IS NULL;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.master_launch_feature(text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.master_launch_feature(text, text) TO authenticated;