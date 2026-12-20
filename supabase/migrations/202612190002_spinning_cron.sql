-- Optional scheduling migration.
-- Run only if pg_cron and pg_net are enabled by the TitanGYM project plan.
-- Supabase's current Cron dashboard may manage this schedule instead.

-- Daily at 02:30 UTC, which is 03:30 in Africa/Tunis in winter and 04:30 in summer.
-- Adjust the UTC schedule if the gym specifies another operating time.
-- This SQL is prepared but is not executed by this repository until the real project is linked.

-- select cron.schedule(
--   'titan-spinning-cleanup-daily',
--   '30 2 * * *',
--   $$select public.cleanup_spinning_reservations();$$
-- );
