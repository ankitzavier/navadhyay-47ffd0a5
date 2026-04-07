
ALTER TABLE public.students 
  ADD COLUMN photo_url text,
  ADD COLUMN payment_receipt_url text,
  ADD COLUMN aadhaar_url text;

INSERT INTO storage.buckets (id, name, public) VALUES ('student-documents', 'student-documents', true);

CREATE POLICY "Admins can upload student documents" ON storage.objects FOR INSERT TO public
  WITH CHECK (bucket_id = 'student-documents' AND (storage.foldername(name))[1] IN (SELECT id::text FROM public.libraries WHERE admin_id = auth.uid()));

CREATE POLICY "Anyone can view student documents" ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'student-documents');

CREATE POLICY "Admins can delete student documents" ON storage.objects FOR DELETE TO public
  USING (bucket_id = 'student-documents' AND (storage.foldername(name))[1] IN (SELECT id::text FROM public.libraries WHERE admin_id = auth.uid()));
