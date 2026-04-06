CREATE TABLE public.micro_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  reward numeric NOT NULL DEFAULT 0,
  type text NOT NULL DEFAULT 'task',
  status text DEFAULT 'open',
  created_by uuid,
  claimed_by uuid,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.micro_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view open tasks" ON public.micro_tasks FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can claim tasks" ON public.micro_tasks FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Admins can create tasks" ON public.micro_tasks FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);