-- Widen room_volunteers choices to include 9=Dance, 10=Tech, 11=Crafts
ALTER TABLE public.room_volunteers
  DROP CONSTRAINT IF EXISTS room_volunteers_room_number_range;

ALTER TABLE public.room_volunteers
  ADD CONSTRAINT room_volunteers_room_number_range CHECK (
    room_number BETWEEN 1 AND 11
  );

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
