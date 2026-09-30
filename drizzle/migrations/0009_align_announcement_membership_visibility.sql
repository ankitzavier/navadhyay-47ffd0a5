-- Student memberships use 'approved' for active access, including announcements in My Hub.
DROP POLICY IF EXISTS "Read shared messages or own feedback" ON public.community_messages;
CREATE POLICY "Read shared messages or own feedback" ON public.community_messages FOR SELECT TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR (type = 'general' AND library_id IS NULL)
  OR (type = 'announcement' AND (
    library_id IS NULL OR EXISTS (
      SELECT 1 FROM public.student_memberships sm
      WHERE sm.library_id = community_messages.library_id
        AND sm.student_user_id = (SELECT auth.uid())
        AND sm.status = 'approved'
    ) OR EXISTS (
      SELECT 1 FROM public.libraries l
      WHERE l.id = community_messages.library_id AND l.admin_id = (SELECT auth.uid())
    )
  ))
  OR (SELECT public.is_master_admin())
);
-- This helper always checks the requester's identity; caller cannot substitute another owner.
CREATE OR REPLACE FUNCTION public.owns_broadcast_channel(_channel_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _user_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.broadcast_channels WHERE id = _channel_id AND owner_id = auth.uid()
  )
$$;