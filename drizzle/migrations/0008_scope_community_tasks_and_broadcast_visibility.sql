-- Shared posts stay discoverable; private feedback and reviews belong to the author and Super Admin.
DROP POLICY IF EXISTS "Anyone authenticated can view community messages" ON public.community_messages;
CREATE POLICY "Read shared messages or own feedback" ON public.community_messages FOR SELECT TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR (type = 'general' AND library_id IS NULL)
  OR (type = 'announcement' AND (
    library_id IS NULL OR EXISTS (
      SELECT 1 FROM public.student_memberships sm
      WHERE sm.library_id = community_messages.library_id
        AND sm.student_user_id = (SELECT auth.uid())
        AND sm.status = 'active'
    ) OR EXISTS (
      SELECT 1 FROM public.libraries l
      WHERE l.id = community_messages.library_id AND l.admin_id = (SELECT auth.uid())
    )
  ))
  OR (SELECT public.is_master_admin())
);

DROP POLICY IF EXISTS "Anyone can view open tasks" ON public.micro_tasks;
CREATE POLICY "Read available and own tasks" ON public.micro_tasks FOR SELECT TO authenticated
USING (
  status = 'open' OR created_by = (SELECT auth.uid()) OR claimed_by = (SELECT auth.uid())
  OR (SELECT public.is_master_admin())
);

-- Channel names are visible to their owners and invited members, not to every signed-in user.
DROP POLICY IF EXISTS "Anyone authenticated can view channels" ON public.broadcast_channels;
CREATE POLICY "Owners and members view channels" ON public.broadcast_channels FOR SELECT TO authenticated
USING (
  owner_id = (SELECT auth.uid())
  OR EXISTS (SELECT 1 FROM public.broadcast_members bm WHERE bm.channel_id = id AND bm.member_id = (SELECT auth.uid()))
  OR (SELECT public.is_master_admin())
);

-- Prevent self-joining an uninvited channel or enumerating its members.
CREATE OR REPLACE FUNCTION public.owns_broadcast_channel(_channel_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.broadcast_channels WHERE id = _channel_id AND owner_id = _user_id)
$$;
REVOKE ALL ON FUNCTION public.owns_broadcast_channel(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.owns_broadcast_channel(uuid, uuid) TO authenticated, service_role;
DROP POLICY IF EXISTS "Anyone authenticated can view broadcast members" ON public.broadcast_members;
CREATE POLICY "Owners and members view broadcast membership" ON public.broadcast_members FOR SELECT TO authenticated
USING (
  member_id = (SELECT auth.uid())
  OR public.owns_broadcast_channel(channel_id, (SELECT auth.uid()))
  OR (SELECT public.is_master_admin())
);
DROP POLICY IF EXISTS "Members and owners can join" ON public.broadcast_members;
CREATE POLICY "Owners invite broadcast members" ON public.broadcast_members FOR INSERT TO authenticated
WITH CHECK (public.owns_broadcast_channel(channel_id, (SELECT auth.uid())));
