-- Execute in a Supabase test database or disposable Postgres test project.
-- These assertions verify constraints and the public RPC contract.

begin;

insert into public.spinning_sessions (id, starts_at, ends_at, status)
values
  ('10000000-0000-4000-8000-000000000001', now() + interval '1 day', now() + interval '1 day 1 hour', 'scheduled'),
  ('10000000-0000-4000-8000-000000000002', now() - interval '2 hour', now() - interval '1 hour', 'scheduled'),
  ('10000000-0000-4000-8000-000000000003', now() + interval '1 day', now() + interval '1 day 1 hour', 'cancelled');

select public.book_spinning_bike(
  '10000000-0000-4000-8000-000000000001', 1, 'Amine', 'Ben Ali'
);

select public.book_spinning_bike(
  '10000000-0000-4000-8000-000000000001', 1, 'Nour', 'Trabelsi'
);

select public.book_spinning_bike(
  '10000000-0000-4000-8000-000000000001', 10, 'Amine', 'Ben Ali'
);

select public.book_spinning_bike(
  '10000000-0000-4000-8000-000000000002', 2, 'Amine', 'Ben Ali'
);

select public.book_spinning_bike(
  '10000000-0000-4000-8000-000000000003', 2, 'Amine', 'Ben Ali'
);

rollback;
