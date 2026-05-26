
-- Saved items
CREATE TABLE public.saved_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  item_type TEXT NOT NULL CHECK (item_type IN ('listing','library','hostel','pg')),
  item_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, item_type, item_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_items TO authenticated;
GRANT ALL ON public.saved_items TO service_role;
ALTER TABLE public.saved_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own saves" ON public.saved_items FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own saves" ON public.saved_items FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own saves" ON public.saved_items FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX idx_saved_items_user ON public.saved_items(user_id, item_type);

-- Listing views counter
ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS views INTEGER NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.increment_listing_views(_listing_id UUID)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.listings SET views = COALESCE(views,0) + 1 WHERE id = _listing_id;
$$;
GRANT EXECUTE ON FUNCTION public.increment_listing_views(UUID) TO authenticated, anon;

-- Price drop alerts (watchers)
CREATE TABLE public.listing_watchers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  listing_id UUID NOT NULL,
  last_price NUMERIC,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, listing_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.listing_watchers TO authenticated;
GRANT ALL ON public.listing_watchers TO service_role;
ALTER TABLE public.listing_watchers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own watchers" ON public.listing_watchers FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Study buddy requests
CREATE TABLE public.study_buddy_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  goal TEXT,
  subjects TEXT[] DEFAULT '{}',
  preferred_time TEXT,
  city TEXT,
  pin_code TEXT,
  bio TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.study_buddy_profiles TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.study_buddy_profiles TO authenticated;
GRANT ALL ON public.study_buddy_profiles TO service_role;
ALTER TABLE public.study_buddy_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone authed views active buddies" ON public.study_buddy_profiles FOR SELECT TO authenticated USING (is_active = true OR auth.uid() = user_id);
CREATE POLICY "Users manage own buddy profile" ON public.study_buddy_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own buddy profile" ON public.study_buddy_profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users delete own buddy profile" ON public.study_buddy_profiles FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TRIGGER trg_buddy_updated BEFORE UPDATE ON public.study_buddy_profiles
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
