# TITAN Spinning — Supabase setup

## Status

The database migration and frontend integration are implemented locally. The real TitanGYM project is not yet connected and no migration has been applied remotely.

The reservation UI lives on the dedicated `spinning.html` page (Vite entry `src/spinning-main.js`). Without Supabase credentials it fails closed (no sessions, all bikes unavailable, confirmation disabled). A clearly labelled local fictional preview is available only in dev at `/spinning.html?demo=1`; it is stripped from production builds.

## Required values

Set these in GitHub Pages environment/build configuration or a local `.env.local`:

- `VITE_SUPABASE_URL=https://<project-ref>.supabase.co`
- `VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...`

Never use or commit a service-role key.

## Apply migrations

Using the Supabase CLI:

```bash
supabase login
supabase link --project-ref <TITAN_GYM_PROJECT_REF>
supabase db push
```

Do not link until the project reference is confirmed as TitanGYM.

Alternatively, open the Supabase SQL Editor and run these files in order:

1. `supabase/migrations/202612190001_init_spinning.sql`
2. `supabase/migrations/202612190002_spinning_cron.sql` only after Cron is enabled

## Add real sessions

Insert sessions only with real gym-approved timestamps:

```sql
insert into public.spinning_sessions
  (starts_at, ends_at, status, booking_closes_at)
values
  ('2026-12-21 18:30:00+01', '2026-12-21 19:30:00+01', 'scheduled', null);
```

Timestamps use `Africa/Tunis`. PostgreSQL stores and compares them as `timestamptz`.

## Public API

- `list_spinning_sessions()` lists future, scheduled, open sessions.
- `get_spinning_session_availability(p_session_id)` returns reserved and available bike numbers only.
- `book_spinning_bike(p_session_id, p_bike_number, p_first_name, p_last_name)` atomically creates a reservation or returns a stable error code.

## Cleanup

Daily cleanup:

- Marks ended scheduled sessions completed.
- Deletes reservations from sessions older than 30 days by default.
- Deletes eligible old completed/cancelled sessions only after reservations are gone.
- Never deletes future or active sessions.
- Records private audit counts in `spinning_cleanup_logs`.

The provisional 30-day retention is configurable in `spinning_cleanup_config.retention_days`.

Enable `pg_cron` in the Supabase project, then schedule `30 2 * * * UTC` to execute:

```sql
select public.cleanup_spinning_reservations();
```

The function may also be run manually for testing.
