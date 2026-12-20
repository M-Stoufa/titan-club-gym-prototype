-- TITAN CLUB GYM — Hash cancellation tokens for secure reservation cancellation
-- Forward-only migration: replaces plaintext UUID tokens with SHA-256 hashes
--
-- Step 1: Add a new column to store the SHA-256 hash of the cancellation token
alter table public.spinning_reservations
add column cancellation_token_hash text;

-- Step 2: Hash existing UUID cancellation tokens and store the hex digest
-- We hash the UUID's string representation using SHA-256
update public.spinning_reservations
set cancellation_token_hash = encode(digest(cancellation_token::text, 'sha256'), 'hex')
where cancellation_token is not null;

-- Step 3: Remove the old plaintext UUID column
alter table public.spinning_reservations
drop column cancellation_token;

-- Step 4: Rename the hash column to the original column name for compatibility
alter table public.spinning_reservations
rename column cancellation_token_hash to cancellation_token;

-- Step 5: Add a comment documenting the change
comment on column public.spinning_reservations.cancellation_token is
  'SHA-256 hash of the cryptographic cancellation token; stored as hex text, compared against hashed token received from frontend at cancellation time. '
  'Plaintext tokens are only ever returned once in the original booking response.';

-- Step 6: Update the cancellation RPC to compare hashed tokens
-- Note: The RPC function will be updated separately to hash the input token
-- before comparison. This migration only changes the storage format.