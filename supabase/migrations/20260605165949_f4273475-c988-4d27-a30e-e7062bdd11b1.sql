-- Extend listing safety scan to auto-flag 18+ / adult-tagged posts so they
-- land in the master moderation queue and stay hidden until approved.
CREATE OR REPLACE FUNCTION public.scan_listing_content()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  banned text[] := ARRAY['porn','xxx','escort','call girl','callgirl','alcohol','daru','sharab','weed','ganja','cocaine','heroin','drugs','sex','nude','adult service'];
  haystack text;
  word text;
  is_adult boolean := false;
BEGIN
  -- Adult category or tag => always pending until master approves
  IF NEW.type = '18+' OR (NEW.tags IS NOT NULL AND ('18+' = ANY(NEW.tags) OR 'adult' = ANY(NEW.tags))) THEN
    NEW.flagged := true;
    NEW.flag_reason := '18+ content — awaiting master approval';
    NEW.approval_status := 'pending';
    is_adult := true;
  END IF;

  IF NOT is_adult THEN
    haystack := lower(coalesce(NEW.title,'') || ' ' || coalesce(NEW.description,''));
    FOREACH word IN ARRAY banned LOOP
      IF position(word IN haystack) > 0 THEN
        NEW.flagged := true;
        NEW.flag_reason := 'Auto-flagged keyword: ' || word;
        NEW.approval_status := 'pending';
        EXIT;
      END IF;
    END LOOP;
  END IF;

  RETURN NEW;
END;
$function$;

-- Backfill any existing 18+ listings into the pending queue
UPDATE public.listings
SET flagged = true,
    approval_status = 'pending',
    flag_reason = COALESCE(flag_reason, '18+ content — awaiting master approval')
WHERE (type = '18+' OR '18+' = ANY(COALESCE(tags,'{}')) OR 'adult' = ANY(COALESCE(tags,'{}')))
  AND approval_status <> 'pending';

-- Ensure realtime publication covers tables the master admin watches
DO $$
BEGIN
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.libraries; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.user_roles; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.listings; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;