-- Tests de base (pgTAP) para el keepalive (US-307, 0011_keepalive).
-- Correr: npx supabase test db tests/db
begin;

select plan(3);

set local role anon;

select is(public.keepalive(), 1, 'anon puede llamar a keepalive()');
select throws_ok(
  'select id from public.clubs limit 1',
  '42501',
  null,
  'anon sigue sin GRANT sobre clubs'
);

reset role;

select is(
  (select prosecdef from pg_proc where oid = 'public.keepalive()'::regprocedure),
  false,
  'keepalive() corre con los permisos de quien la llama (no security definer)'
);

select * from finish();
rollback;
