ALTER TABLE public.brand_meetings ALTER COLUMN booked_by DROP NOT NULL;
GRANT INSERT ON public.brand_meetings TO anon;
CREATE POLICY "Visitors book meetings" ON public.brand_meetings FOR INSERT TO anon, authenticated
  WITH CHECK (booked_by IS NULL AND status = 'scheduled' AND scheduled_at > now()
    AND length(name) BETWEEN 1 AND 100 AND length(business) BETWEEN 1 AND 150
    AND length(email) BETWEEN 3 AND 255 AND length(phone) BETWEEN 6 AND 20
    AND length(topic) <= 100 AND coalesce(length(notes),0) <= 1000);