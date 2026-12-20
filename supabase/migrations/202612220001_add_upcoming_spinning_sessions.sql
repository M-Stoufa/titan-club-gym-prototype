-- Add upcoming spinning sessions for the confirmed gym schedule
-- Monday, Wednesday, Friday at 18:30 local time (Tunisia UTC+1 = 17:30 UTC)
-- First sessions: Monday Dec 21, Wednesday Dec 23, Friday Dec 25 2026

INSERT INTO public.spinning_sessions (starts_at, ends_at, status)
VALUES 
  (TIMESTAMP '2026-12-21 17:30:00+00', TIMESTAMP '2026-12-21 19:30:00+00', 'scheduled'),
  (TIMESTAMP '2026-12-23 17:30:00+00', TIMESTAMP '2026-12-23 19:30:00+00', 'scheduled'),
  (TIMESTAMP '2026-12-25 17:30:00+00', TIMESTAMP '2026-12-25 19:30:00+00', 'scheduled');
