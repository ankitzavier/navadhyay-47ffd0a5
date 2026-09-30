-- Use qualified channel IDs and the non-recursive owner helper for membership reads and removals.
DROP POLICY IF EXISTS "Owners and members view channels" ON public.broadcast_channels;
CREATE POLICY "Owners and members view channels" ON public.broadcast_channels FOR SELECT TO authenticated
USING (
  owner_id = (SELECT auth.uid())
  OR EXISTS (
    SELECT 1 FROM public.broadcast_members bm
    WHERE bm.channel_id = broadcast_channels.id AND bm.member_id = (SELECT auth.uid())
  )
  OR (SELECT public.is_master_admin())
);
DROP POLICY IF EXISTS "Members and owners can view broadcast members" ON public.broadcast_members;
DROP POLICY IF EXISTS "Members or owners can remove" ON public.broadcast_members;
CREATE POLICY "Members or owners remove broadcast membership" ON public.broadcast_members FOR DELETE TO authenticated
USING (member_id = (SELECT auth.uid()) OR public.owns_broadcast_channel(channel_id, (SELECT auth.uid())));
