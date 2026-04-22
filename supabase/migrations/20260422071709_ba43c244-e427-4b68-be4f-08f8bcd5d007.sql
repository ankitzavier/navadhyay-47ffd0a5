ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS gender text;

CREATE TABLE IF NOT EXISTS public.communities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  owner_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.communities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view communities"
  ON public.communities FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can create their own communities"
  ON public.communities FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can update own communities"
  ON public.communities FOR UPDATE TO authenticated
  USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can delete own communities"
  ON public.communities FOR DELETE TO authenticated
  USING (auth.uid() = owner_id);

ALTER TABLE public.community_messages ADD COLUMN IF NOT EXISTS community_id uuid;
ALTER TABLE public.community_messages ADD COLUMN IF NOT EXISTS library_id uuid;