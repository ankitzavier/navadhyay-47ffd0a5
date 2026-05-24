-- Prevent users from tampering with reward/title/description/type when claiming a micro_task.
-- Only allow updating claimed_by and status during a claim operation by non-creators.
CREATE OR REPLACE FUNCTION public.prevent_micro_task_tampering()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow task creator full edit rights
  IF auth.uid() = OLD.created_by THEN
    RETURN NEW;
  END IF;

  -- For non-creators (claimers), only claimed_by and status may change
  IF NEW.title IS DISTINCT FROM OLD.title
     OR NEW.description IS DISTINCT FROM OLD.description
     OR NEW.reward IS DISTINCT FROM OLD.reward
     OR NEW.type IS DISTINCT FROM OLD.type
     OR NEW.created_by IS DISTINCT FROM OLD.created_by
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Only task creator can modify task content';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS micro_tasks_prevent_tampering ON public.micro_tasks;
CREATE TRIGGER micro_tasks_prevent_tampering
BEFORE UPDATE ON public.micro_tasks
FOR EACH ROW
EXECUTE FUNCTION public.prevent_micro_task_tampering();