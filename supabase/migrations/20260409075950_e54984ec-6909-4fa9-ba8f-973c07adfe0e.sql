
-- Add is_blocked column to profiles
ALTER TABLE public.profiles ADD COLUMN is_blocked boolean DEFAULT false;

-- Create security definer function to check master admin
CREATE OR REPLACE FUNCTION public.is_master_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = auth.uid()
    AND email = 'ankitzavier@gmail.com'
  )
$$;

-- Allow master admin to view all user_roles
CREATE POLICY "Master admin can view all roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (public.is_master_admin());

-- Allow master admin to update any profile (for blocking)
CREATE POLICY "Master admin can update any profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (public.is_master_admin());
