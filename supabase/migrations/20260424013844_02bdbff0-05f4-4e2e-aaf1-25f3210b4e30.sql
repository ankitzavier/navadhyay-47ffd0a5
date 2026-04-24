DROP POLICY IF EXISTS "Anyone can claim invite by code" ON public.workspace_members;

CREATE POLICY "Anyone can claim invite by code"
  ON public.workspace_members FOR UPDATE
  TO authenticated
  USING (invite_code IS NOT NULL AND status = 'pending')
  WITH CHECK (
    invite_code IS NOT NULL
    AND status = 'pending'
    AND invited_user_id = auth.uid()
  );