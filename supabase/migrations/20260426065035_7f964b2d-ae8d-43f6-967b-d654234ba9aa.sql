-- Allow admins to delete billing records for their libraries
CREATE POLICY "Admins can delete billing in their libraries"
ON public.billing_records
FOR DELETE
USING (library_id IN ( SELECT public.get_admin_library_ids(auth.uid()) ));