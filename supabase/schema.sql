-- ==============================================================================
-- CSM VOLUNTEER POLL — Supabase PostgreSQL Schema
-- Shares the same Supabase project as CinePoll (pcoeratnimcfhjsqgten).
-- Supports: multi-select per roll number, max 7 volunteers per option (1–11).
-- Run this script in: Supabase Dashboard -> SQL Editor -> New Query
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.room_volunteers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roll_number TEXT NOT NULL,
  room_number INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- One row per (roll_number, option); a student can pick multiple options
  CONSTRAINT room_volunteers_roll_room_unique UNIQUE (roll_number, room_number),

  -- Enforce fixed format: 24VD_A66__
  -- Section 1 (1A): 01-71 | Section 5 (5A): 01-06
  CONSTRAINT room_volunteers_roll_number_format CHECK (
    roll_number ~ '^24VD(?:1A66(?:0[1-9]|[1-6][0-9]|7[01])|5A660[1-6])$'
  ),

  -- Enforce Rooms 1-8 and Fest Teams (9=Dance, 10=Tech, 11=Crafts)
  CONSTRAINT room_volunteers_room_number_range CHECK (
    room_number BETWEEN 1 AND 11
  )
);

CREATE INDEX IF NOT EXISTS idx_room_volunteers_room_number
  ON public.room_volunteers (room_number);

CREATE INDEX IF NOT EXISTS idx_room_volunteers_roll_number
  ON public.room_volunteers (roll_number);

CREATE INDEX IF NOT EXISTS idx_room_volunteers_updated_at
  ON public.room_volunteers (updated_at DESC);

CREATE OR REPLACE FUNCTION public.set_room_volunteers_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_room_volunteers_updated_at ON public.room_volunteers;
CREATE TRIGGER trg_room_volunteers_updated_at
BEFORE UPDATE ON public.room_volunteers
FOR EACH ROW
EXECUTE FUNCTION public.set_room_volunteers_updated_at();

-- ==============================================================================
-- Row Level Security (RLS)
-- Block direct public access; only server-side API (service_role) reads/writes.
-- ==============================================================================

ALTER TABLE public.room_volunteers ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.room_volunteers FROM PUBLIC;
REVOKE ALL ON TABLE public.room_volunteers FROM anon;
REVOKE ALL ON TABLE public.room_volunteers FROM authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.room_volunteers TO service_role;

-- Atomic aggregate counts for options 1-11 (service_role only)
CREATE OR REPLACE FUNCTION public.get_room_volunteer_counts()
RETURNS TABLE (room_number INTEGER, volunteer_count BIGINT)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.room_no::INTEGER AS room_number, COUNT(v.id)::BIGINT AS volunteer_count
  FROM generate_series(1, 11) AS r(room_no)
  LEFT JOIN public.room_volunteers v ON v.room_number = r.room_no
  GROUP BY r.room_no
  ORDER BY r.room_no;
$$;

REVOKE ALL ON FUNCTION public.get_room_volunteer_counts() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_room_volunteer_counts() FROM anon;
REVOKE ALL ON FUNCTION public.get_room_volunteer_counts() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.get_room_volunteer_counts() TO service_role;

-- ==============================================================================
-- Atomic multi-select setter enforcing max 7 volunteers per option (1-11)
-- ==============================================================================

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
  -- Serialize capacity checks across concurrent requests
  PERFORM pg_advisory_xact_lock(hashtext('csm_room_volunteers_cap_lock'));

  -- Normalize & deduplicate requested options
  SELECT COALESCE(ARRAY(
    SELECT DISTINCT r
    FROM unnest(COALESCE(p_room_numbers, ARRAY[]::INTEGER[])) AS r
    ORDER BY r
  ), ARRAY[]::INTEGER[])
  INTO v_clean_rooms;

  -- Validate roll format
  IF p_roll_number !~ '^24VD(?:1A66(?:0[1-9]|[1-6][0-9]|7[01])|5A660[1-6])$' THEN
    RETURN QUERY SELECT FALSE, 'INVALID_ROLL_NUMBER'::TEXT, NULL::INTEGER;
    RETURN;
  END IF;

  -- Validate every option is 1..11
  FOREACH v_room IN ARRAY v_clean_rooms LOOP
    IF v_room < 1 OR v_room > 11 THEN
      RETURN QUERY SELECT FALSE, 'INVALID_ROOM_NUMBER'::TEXT, v_room;
      RETURN;
    END IF;
  END LOOP;

  -- Remove options that the student unchecked
  DELETE FROM public.room_volunteers
  WHERE roll_number = p_roll_number
    AND NOT (room_number = ANY(v_clean_rooms));

  -- Check capacity (max 7) for each newly added option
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
        -- Raise exception? Better: return cleanly after rolling back via error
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
