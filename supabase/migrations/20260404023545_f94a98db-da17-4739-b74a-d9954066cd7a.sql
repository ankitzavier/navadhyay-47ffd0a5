
-- Create notifications table
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'info',
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications" ON public.notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own notifications" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Authenticated can insert notifications" ON public.notifications FOR INSERT TO authenticated WITH CHECK (true);

-- Enable realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- Student self-attendance: allow students with approved memberships to insert attendance
CREATE POLICY "Students can insert own attendance" ON public.attendance_logs
FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.student_memberships sm
    JOIN public.members m ON m.library_id = sm.library_id AND m.unique_code = sm.unique_code
    WHERE sm.student_user_id = auth.uid()
    AND sm.status = 'approved'
    AND sm.library_id = attendance_logs.library_id
    AND m.id = attendance_logs.member_id
  )
);

-- Students can update their own open attendance (for exit)
CREATE POLICY "Students can update own attendance" ON public.attendance_logs
FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.student_memberships sm
    JOIN public.members m ON m.library_id = sm.library_id AND m.unique_code = sm.unique_code
    WHERE sm.student_user_id = auth.uid()
    AND sm.status = 'approved'
    AND sm.library_id = attendance_logs.library_id
    AND m.id = attendance_logs.member_id
  )
);

-- Students can view their own attendance
CREATE POLICY "Students can view own attendance" ON public.attendance_logs
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.student_memberships sm
    JOIN public.members m ON m.library_id = sm.library_id AND m.unique_code = sm.unique_code
    WHERE sm.student_user_id = auth.uid()
    AND sm.status = 'approved'
    AND sm.library_id = attendance_logs.library_id
    AND m.id = attendance_logs.member_id
  )
);
