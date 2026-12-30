-- Enable multi-select per roll number and enforce max 7 volunteers per option (1-11)
ALTER TABLE public.room_volunteers
  DROP CONSTRAINT IF EXISTS room_volunteers_roll_number_unique;

ALTER TABLE public.room_volunteers
  DROP CONSTRAINT IF EXISTS room_volunteers_roll_room_unique;

ALTER TABLE public.room_volunteers
  ADD CONSTRAINT room_volunteers_roll_room_unique UNIQUE (roll_number, room_number);

CREATE INDEX IF NOT EXISTS idx_room_volunteers_roll_number
  ON public.room_volunteers (roll_number);

GRANT DELETE ON TABLE public.room_volunteers TO service_role;

CREATE OR REPLACE FUNCTION public.set_volunteer_choices(
  p_roll_number TEXT,
  p_room_numbers INTEGER[]
)
RETURNS TABLE (
  ok BOOLEAN,
  error_code TEXT,
  full_room INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_rooms INTEGER[];
  v_room INTEGER;
  v_count INTEGER;
  v_already_has BOOLEAN;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('csm_room_volunteers_cap_lock'));

  SELECT COALESCE(ARRAY(
    SELECT DISTINCT r
    FROM unnest(COALESCE(p_room_numbers, ARRAY[]::INTEGER[])) AS r
    ORDER BY r
  ), ARRAY[]::INTEGER[])
  INTO v_clean_rooms;

  IF p_roll_number !~ '^24VD(?:1A66(?:0[1-9]|[1-6][0-9]|7[01])|5A660[1-6])$' THEN
    RETURN QUERY SELECT FALSE, 'INVALID_ROLL_NUMBER'::TEXT, NULL::INTEGER;
    RETURN;
  END IF;

  FOREACH v_room IN ARRAY v_clean_rooms LOOP
    IF v_room < 1 OR v_room > 11 THEN
      RETURN QUERY SELECT FALSE, 'INVALID_ROOM_NUMBER'::TEXT, v_room;
      RETURN;
    END IF;
  END LOOP;

  DELETE FROM public.room_volunteers
  WHERE roll_number = p_roll_number
    AND NOT (room_number = ANY(v_clean_rooms));

  FOREACH v_room IN ARRAY v_clean_rooms LOOP
    SELECT EXISTS (
      SELECT 1 FROM public.room_volunteers
      WHERE roll_number = p_roll_number AND room_number = v_room
    ) INTO v_already_has;

    IF NOT v_already_has THEN
      SELECT COUNT(*)::INTEGER INTO v_count
      FROM public.room_volunteers
      WHERE room_number = v_room;

      IF v_count >= 7 THEN
        RAISE EXCEPTION 'OPTION_FULL:%', v_room;
      END IF;

      INSERT INTO public.room_volunteers (roll_number, room_number)
      VALUES (p_roll_number, v_room);
    END IF;
  END LOOP;

  RETURN QUERY SELECT TRUE, NULL::TEXT, NULL::INTEGER;
END;
$$;

REVOKE ALL ON FUNCTION public.set_volunteer_choices(TEXT, INTEGER[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.set_volunteer_choices(TEXT, INTEGER[]) FROM anon;
REVOKE ALL ON FUNCTION public.set_volunteer_choices(TEXT, INTEGER[]) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.set_volunteer_choices(TEXT, INTEGER[]) TO service_role;
