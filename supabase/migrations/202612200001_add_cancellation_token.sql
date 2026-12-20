-- TITAN CLUB GYM — Add cancellation token for spinning reservations
-- Forward-only migration: adds cancellation_token to spinning_reservations

create extension if not exists pgcrypto;

alter table public.spinning_reservations
add column cancellation_token uuid
default gen_random_uuid();

comment on column public.spinning_reservations.cancellation_token is
  'Cryptographic token hash for secure reservation cancellation; stored as uuid, compared against plaintext received from frontend at booking time';