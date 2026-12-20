-- TITAN CLUB GYM — Spinning reservation system
-- Forward-only migration for Supabase project TitanGYM.

create extension if not exists pgcrypto;

create table if not exists public.spinning_sessions (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'scheduled',
  booking_closes_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint spinning_sessions_status_check check (status in ('scheduled', 'cancelled', 'completed')),
  constraint spinning_sessions_time_check check (ends_at > starts_at),
  constraint spinning_sessions_booking_close_check check (booking_closes_at is null or booking_closes_at <= starts_at)
);

create table if not exists public.spinning_reservations (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.spinning_sessions(id) on delete restrict,
  bike_number integer not null,
  first_name text not null,
  last_name text not null,
  created_at timestamptz not null default now(),
  constraint spinning_reservations_bike_check check (bike_number between 1 and 9),
  constraint spinning_reservations_first_name_check check (length(btrim(first_name)) between 1 and 80),
  constraint spinning_reservations_last_name_check check (length(btrim(last_name)) between 1 and 80),
  constraint spinning_reservations_unique_bike unique (session_id, bike_number)
);

create table if not exists public.spinning_cleanup_config (
  id boolean primary key default true,
  retention_days integer not null default 30,
  delete_old_sessions boolean not null default true,
  updated_at timestamptz not null default now(),
  constraint spinning_cleanup_config_singleton check (id),
  constraint spinning_cleanup_retention_check check (retention_days between 1 and 3650)
);

insert into public.spinning_cleanup_config (id)
values (true)
on conflict (id) do nothing;

create table if not exists public.spinning_cleanup_logs (
  id uuid primary key default gen_random_uuid(),
  ran_at timestamptz not null default now(),
  success boolean not null,
  sessions_completed integer not null default 0,
  reservations_deleted integer not null default 0,
  sessions_deleted integer not null default 0,
  error_message text
);

create index if not exists spinning_sessions_starts_at_idx on public.spinning_sessions (starts_at);
create index if not exists spinning_sessions_status_starts_at_idx on public.spinning_sessions (status, starts_at);
create index if not exists spinning_reservations_session_id_idx on public.spinning_reservations (session_id);

alter table public.spinning_sessions enable row level security;
alter table public.spinning_reservations enable row level security;
alter table public.spinning_cleanup_config enable row level security;
alter table public.spinning_cleanup_logs enable row level security;

revoke all on table public.spinning_sessions from anon, authenticated;
revoke all on table public.spinning_reservations from anon, authenticated;
revoke all on table public.spinning_cleanup_config from anon, authenticated;
revoke all on table public.spinning_cleanup_logs from anon, authenticated;

create or replace function public.list_spinning_sessions()
returns table (
  id uuid,
  starts_at timestamptz,
  ends_at timestamptz,
  status text,
  available_bikes integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.starts_at, s.ends_at, s.status,
         (9 - count(r.id)::integer) as available_bikes
  from public.spinning_sessions s
  left join public.spinning_reservations r on r.session_id = s.id
  where s.status = 'scheduled'
    and s.ends_at > now()
    and s.starts_at > now()
    and (s.booking_closes_at is null or s.booking_closes_at > now())
  group by s.id, s.starts_at, s.ends_at, s.status
  having count(r.id) < 9
  order by s.starts_at asc;
$$;

create or replace function public.get_spinning_session_availability(p_session_id uuid)
returns table (
  id uuid,
  starts_at timestamptz,
  ends_at timestamptz,
  status text,
  reserved_bike_numbers integer[],
  available_bike_numbers integer[],
  available_bikes integer
)
language sql
stable
security definer
set search_path = ''
as $$
  with chosen as (
    select s.*
    from public.spinning_sessions s
    where s.id = p_session_id
      and s.status = 'scheduled'
      and s.ends_at > now()
      and s.starts_at > now()
      and (s.booking_closes_at is null or s.booking_closes_at > now())
  ), reserved as (
    select coalesce(array_agg(r.bike_number order by r.bike_number), '{}'::integer[]) as bikes
    from public.spinning_reservations r
    join chosen c on c.id = r.session_id
  )
  select c.id,
         c.starts_at,
         c.ends_at,
         c.status,
         reserved.bikes,
         array(select n from generate_series(1,9) n where not n = any(reserved.bikes) order by n),
         9 - cardinality(reserved.bikes)
  from chosen c
  cross join reserved;
$$;

create or replace function public.book_spinning_bike(
  p_session_id uuid,
  p_bike_number integer,
  p_first_name text,
  p_last_name text
)
returns table (
  success boolean,
  code text,
  reservation_id uuid,
  session_id uuid,
  bike_number integer
)
language plpgsql
security definer
set search_path = ''
set statement_timeout = '5s'
as $$
declare
  v_session public.spinning_sessions%rowtype;
  v_reservation_id uuid;
  v_first_name text := btrim(p_first_name);
  v_last_name text := btrim(p_last_name);
begin
  if p_session_id is null then
    return query select false, 'INVALID_SESSION', null::uuid, null::uuid, null::integer;
    return;
  end;

  if p_bike_number is null or p_bike_number < 1 or p_bike_number > 9 then
    return query select false, 'INVALID_BIKE', null::uuid, p_session_id, p_bike_number;
    return;
  end;

  if v_first_name is null or v_first_name = '' or length(v_first_name) > 80 then
    return query select false, 'INVALID_FIRST_NAME', null::uuid, p_session_id, p_bike_number;
    return;
  end;

  if v_last_name is null or v_last_name = '' or length(v_last_name) > 80 then
    return query select false, 'INVALID_LAST_NAME', null::uuid, p_session_id, p_bike_number;
    return;
  end;

  select s.* into v_session
  from public.spinning_sessions s
  where s.id = p_session_id
  for update;

  if not found then
    return query select false, 'SESSION_NOT_FOUND', null::uuid, p_session_id, p_bike_number;
    return;
  end;

  if v_session.status <> 'scheduled' then
    return query select false, 'SESSION_CLOSED', null::uuid, p_session_id, p_bike_number;
    return;
  end;

  if v_session.ends_at <= now() or v_session.starts_at <= now() then
    return query select false, 'SESSION_EXPIRED', null::uuid, p_session_id, p_bike_number;
    return;
  end;

  if v_session.booking_closes_at is not null and v_session.booking_closes_at <= now() then
    return query select false, 'BOOKING_CLOSED', null::uuid, p_session_id, p_bike_number;
    return;
  end;

  if exists (
    select 1
    from public.spinning_reservations r
    where r.session_id = p_session_id
      and r.bike_number = p_bike_number
  ) then
    return query select false, 'BIKE_RESERVED', null::uuid, p_session_id, p_bike_number;
    return;
  end;

  begin
    insert into public.spinning_reservations
      (session_id, bike_number, first_name, last_name)
    values
      (p_session_id, p_bike_number, v_first_name, v_last_name)
    returning id into v_reservation_id;
  exception
    when unique_violation then
      return query select false, 'BIKE_RESERVED', null::uuid, p_session_id, p_bike_number;
      return;
  end;

  return query select true, 'RESERVED', v_reservation_id, p_session_id, p_bike_number;
end;
$$;

create or replace function public.cleanup_spinning_reservations()
returns table (
  success boolean,
  sessions_completed integer,
  reservations_deleted integer,
  sessions_deleted integer,
  error_message text
)
language plpgsql
security definer
set search_path = ''
set statement_timeout = '30s'
as $$
declare
  v_retention_days integer;
  v_delete_sessions boolean;
  v_cutoff timestamptz;
  v_completed integer := 0;
  v_reservations_deleted integer := 0;
  v_sessions_deleted integer := 0;
  v_error text;
begin
  select c.retention_days, c.delete_old_sessions
  into v_retention_days, v_delete_sessions
  from public.spinning_cleanup_config c
  where c.id = true;

  v_retention_days := coalesce(v_retention_days, 30);
  v_delete_sessions := coalesce(v_delete_sessions, true);
  v_cutoff := now() - make_interval(days => v_retention_days);

  update public.spinning_sessions s
  set status = 'completed', updated_at = now()
  where s.status = 'scheduled'
    and s.ends_at <= now();
  get diagnostics v_completed = row_count;

  delete from public.spinning_reservations r
  using public.spinning_sessions s
  where r.session_id = s.id
    and s.ends_at <= v_cutoff;
  get diagnostics v_reservations_deleted = row_count;

  if v_delete_sessions then
    delete from public.spinning_sessions s
    where s.status in ('completed', 'cancelled')
      and s.ends_at <= v_cutoff
      and not exists (
        select 1 from public.spinning_reservations r
        where r.session_id = s.id
      );
    get diagnostics v_sessions_deleted = row_count;
  end;

  insert into public.spinning_cleanup_logs
    (success, sessions_completed, reservations_deleted, sessions_deleted)
  values
    (true, v_completed, v_reservations_deleted, v_sessions_deleted);

  return query select true, v_completed, v_reservations_deleted, v_sessions_deleted, null::text;
exception
  when others then
    v_error := sqlerrm;
    begin
      insert into public.spinning_cleanup_logs
        (success, sessions_completed, reservations_deleted, sessions_deleted, error_message)
      values
        (false, v_completed, v_reservations_deleted, v_sessions_deleted, v_error);
    exception
      when others then
        v_error := v_error || ' (cleanup log insert also failed)';
    end;
    return query select false, v_completed, v_reservations_deleted, v_sessions_deleted, v_error;
end;
$$;

revoke all on function public.list_spinning_sessions() from public;
revoke all on function public.get_spinning_session_availability(uuid) from public;
revoke all on function public.book_spinning_bike(uuid, integer, text, text) from public;
revoke all on function public.cleanup_spinning_reservations() from public;

grant execute on function public.list_spinning_sessions() to anon, authenticated;
grant execute on function public.get_spinning_session_availability(uuid) to anon, authenticated;
grant execute on function public.book_spinning_bike(uuid, integer, text, text) to anon, authenticated;

revoke all on function public.cleanup_spinning_reservations() from anon, authenticated;

comment on function public.list_spinning_sessions() is 'Public sanitized list of upcoming bookable Spinning sessions.';
comment on function public.get_spinning_session_availability(uuid) is 'Public sanitized availability for one Spinning session; no customer names or reservation IDs.';
comment on function public.book_spinning_bike(uuid, integer, text, text) is 'Atomic public Spinning reservation RPC with session locking and duplicate-bike protection.';
comment on function public.cleanup_spinning_reservations() is 'Restricted maintenance RPC; execute only through postgres/service scheduling, never for anon/public visitors.';
