CREATE OR REPLACE FUNCTION public.generate_member_code(_library_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_name text;
  v_prefix text;
  v_date text;
  v_seq int;
  v_code text;
BEGIN
  SELECT name INTO v_name FROM public.libraries WHERE id = _library_id;
  IF v_name IS NULL THEN
    v_name := 'LIBR';
  END IF;

  -- 4-letter A-Z prefix from library name (uppercase, strip non-letters, pad with X)
  v_prefix := upper(regexp_replace(v_name, '[^A-Za-z]', '', 'g'));
  IF length(v_prefix) < 4 THEN
    v_prefix := rpad(v_prefix, 4, 'X');
  ELSE
    v_prefix := substr(v_prefix, 1, 4);
  END IF;

  -- YYMMDD date stamp
  v_date := to_char(now(), 'YYMMDD');

  -- Per-library + per-day sequence
  SELECT COUNT(*) + 1 INTO v_seq
  FROM public.members
  WHERE library_id = _library_id
    AND unique_code LIKE v_prefix || v_date || '%';

  -- Format: PREFIX(4) + YYMMDD(6) + SEQ(3) e.g. NAVA260504001
  v_code := v_prefix || v_date || lpad(v_seq::text, 3, '0');
  RETURN v_code;
END;
$function$;