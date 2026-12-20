-- TITAN CLUB GYM — Add cancellation support and partial unique index
-- Forward-only migration: adds cancellation tracking and enables rebooking

-- Add cancellation_token column (uuid, generated on insert)
alter table public.spinning_reservations
add column cancellation_token uuid
default gen_random_uuid();

comment on column public.spinning_reservations.cancellation_token is
  'Cryptographic token for secure reservation cancellation; stored as uuid, compared against plaintext received from frontend at booking time';

-- Add cancelled_at column
alter table public.spinning_reservations
add column cancelled_at timestamptz;

-- Drop old full unique constraint and replace with partial index
-- This allows rebooking a bike after cancellation while preventing
-- multiple active reservations for the same session/bike combination
alter table public.spinning_reservations
drop constraint if exists spinning_reservations_unique_bike;

create unique index spinning_reservations_active_bike_idx
on public.spinning_reservations (session_id, bike_number)
where cancelled_at is null;

comment on index public.spinning_reservations_active_bike_idx is
  'Partial unique index: ensures one active reservation per (session, bike).'/
  'Rows with cancelled_at are excluded, allowing the bike to be rebooked.';