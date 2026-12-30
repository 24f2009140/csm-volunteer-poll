-- ==============================================================================
-- CSM VOLUNTEER POLL — Supabase PostgreSQL Schema
-- Shares the same Supabase project as CinePoll (pcoeratnimcfhjsqgten).
-- Run this script in: Supabase Dashboard -> SQL Editor -> New Query
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.room_volunteers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roll_number TEXT NOT NULL,
  room_number INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- One active room choice per roll number (can be changed via UPSERT)
  CONSTRAINT room_volunteers_roll_number_unique UNIQUE (roll_number),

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

CREATE INDEX IF NOT EXISTS idx_room_volunteers_updated_at
  ON public.room_volunteers (updated_at DESC);

-- Auto-update updated_at on row updates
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

GRANT SELECT, INSERT, UPDATE ON TABLE public.room_volunteers TO service_role;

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
