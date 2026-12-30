# CSM Volunteer Poll

Room volunteer signup poll (Rooms 1–8) sharing the same Supabase database as **CinePoll** (`pcoeratnimcfhjsqgten`).

## Features
- **Fixed Roll Number Format:** `24VD_A66__`
  - Section `1` (`1A`): roll numbers `01`–`71`
  - Section `5` (`5A`): roll numbers `01`–`06`
- **Pick One Room (1–8):** Live volunteer counts per room help balance volunteers across rooms.
- **Join as Volunteer & Change Choice:** Uses PostgreSQL `UPSERT` on `roll_number`, so volunteers can update their selected room anytime.
- **Shared Supabase DB:** Uses a dedicated `public.room_volunteers` table with RLS enabled (server-side `service_role` only). Does not modify CinePoll's tables.

## Database Setup
Run [`supabase/schema.sql`](./supabase/schema.sql) in the CinePoll Supabase project's SQL Editor (or apply via Supabase CLI migration).

## Environment Variables
Configure these in Vercel (and locally in `.env`, which is gitignored):
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

## Commands
```bash
npm install
npm run typecheck
npm run build
```
