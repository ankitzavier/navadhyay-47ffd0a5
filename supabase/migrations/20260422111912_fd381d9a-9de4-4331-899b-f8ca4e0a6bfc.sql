CREATE TABLE IF NOT EXISTS public.broadcast_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  library_id uuid,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.broadcast_channels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone authenticated can view channels" ON public.broadcast_channels
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Owners manage own channels" ON public.broadcast_channels
  FOR ALL TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

CREATE TABLE IF NOT EXISTS public.broadcast_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id uuid NOT NULL,
  member_id uuid NOT NULL,
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(channel_id, member_id)
);
ALTER TABLE public.broadcast_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone authenticated can view broadcast members" ON public.broadcast_members
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Members and owners can join" ON public.broadcast_members
  FOR INSERT TO authenticated WITH CHECK (
    auth.uid() = member_id
    OR EXISTS (SELECT 1 FROM public.broadcast_channels c WHERE c.id = channel_id AND c.owner_id = auth.uid())
  );
CREATE POLICY "Members or owners can remove" ON public.broadcast_members
  FOR DELETE TO authenticated USING (
    auth.uid() = member_id
    OR EXISTS (SELECT 1 FROM public.broadcast_channels c WHERE c.id = channel_id AND c.owner_id = auth.uid())
  );

ALTER PUBLICATION supabase_realtime ADD TABLE public.broadcast_members;