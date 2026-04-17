CREATE TABLE public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  library_id uuid NOT NULL,
  title text NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  category text DEFAULT 'general',
  expense_date date DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage own expenses" ON public.expenses
  FOR ALL USING (library_id IN (SELECT public.get_admin_library_ids(auth.uid())))
  WITH CHECK (library_id IN (SELECT public.get_admin_library_ids(auth.uid())));
CREATE INDEX idx_expenses_library_id ON public.expenses(library_id);