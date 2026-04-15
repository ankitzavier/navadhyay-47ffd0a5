
ALTER TABLE public.libraries ADD COLUMN is_verified boolean DEFAULT false;

-- Allow master admin to update any library (for verified toggle)
CREATE POLICY "Master admin can update any library"
ON public.libraries
FOR UPDATE
TO authenticated
USING (is_master_admin());

-- Allow master admin to view all libraries
CREATE POLICY "Master admin can view all libraries"
ON public.libraries
FOR SELECT
TO authenticated
USING (is_master_admin());

-- Allow master admin to delete any listing
CREATE POLICY "Master admin can delete any listing"
ON public.listings
FOR DELETE
TO authenticated
USING (is_master_admin());

-- Allow master admin to view all listings
CREATE POLICY "Master admin can view all listings"
ON public.listings
FOR SELECT
TO authenticated
USING (is_master_admin());
