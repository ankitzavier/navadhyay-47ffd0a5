
-- Add weekly study goal to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS weekly_study_goal numeric DEFAULT 0;

-- Create community messages table
CREATE TABLE public.community_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  content text NOT NULL,
  type text NOT NULL DEFAULT 'general',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.community_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view community messages"
ON public.community_messages FOR SELECT TO authenticated
USING (true);

CREATE POLICY "Users can insert own community messages"
ON public.community_messages FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own community messages"
ON public.community_messages FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.community_messages;
