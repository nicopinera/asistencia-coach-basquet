-- Tests de base (pgTAP) de las vistas de estadísticas (US-401, US-405, US-406) y del apto médico (US-702).
-- Los números se prueban en tests/integration/stats.test.ts; acá, permisos y estructura.
-- Correr: npx supabase test db tests/db
begin;

select plan(22);

-- security_invoker: sin esto la vista corre como su dueño y se saltea la RLS (AC3).
select ok(
  coalesce((
    select 'security_invoker=true' = any(c.reloptions)
    from pg_class c
    where c.oid = format('public.%I', v)::regclass
  ), false),
  v || ' respeta la RLS de quien consulta'
)
from unnest(array['player_attendance', 'membership_facts', 'category_monthly_stats',
  'category_season_stats', 'club_monthly_stats', 'player_seasons',
  'held_sessions', 'club_season_stats']) as v;

select table_privs_are('public', v, 'anon', array[]::text[], 'anon no lee ' || v)
from unnest(array['player_attendance', 'membership_facts', 'category_monthly_stats',
  'category_season_stats', 'club_monthly_stats', 'player_seasons',
  'held_sessions', 'club_season_stats']) as v;

select function_privs_are('public', 'attendance_ranking', array['uuid', 'date', 'date'],
  'anon', array[]::text[], 'anon no puede pedir el ranking');
select function_privs_are('public', 'attendance_ranking', array['uuid', 'date', 'date'],
  'authenticated', array['EXECUTE'], 'authenticated puede pedir el ranking');

select function_privs_are('public', 'search_club_players', array['uuid', 'integer', 'text'],
  'anon', array[]::text[], 'anon no puede buscar jugadores');
select function_privs_are('public', 'search_club_players', array['uuid', 'integer', 'text'],
  'authenticated', array['EXECUTE'], 'authenticated puede buscar jugadores');

-- Apto médico
select col_type_is('public', 'players', 'medical_cleared_until', 'date',
  'players.medical_cleared_until es date');
select col_is_null('public', 'players', 'medical_cleared_until',
  'el apto es opcional (null = sin apto)');

select * from finish();
rollback;
