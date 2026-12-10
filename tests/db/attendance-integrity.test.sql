-- Tests de base (pgTAP) para la integridad de la asistencia (US-304, 0009_attendance_integrity).
-- Correr: npx supabase test db tests/db
begin;

select plan(24);

-- Arrange (como postgres, sin RLS). Club de A con U13 (2026):
--   f1: desde el 1/3, presente el 14/3 y el 21/3.
--   f2: desde el 1/3, sin asistencias.
--   f3: desde el 10/3, presente el 14/3.
-- Club A2 de A y club B1 de B: una clase con un presente cada uno (para las cascadas, RN-07).
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local');

insert into public.clubs (id, coach_id, name) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000000a', 'Club A1'),
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-00000000000a', 'Club A2'),
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-00000000000b', 'Club B1');

insert into public.categories (id, club_id, name, season_year) values
  ('00000000-0000-0000-0000-000000000ca1', '00000000-0000-0000-0000-0000000000a1', 'U13', 2026),
  ('00000000-0000-0000-0000-000000000ca2', '00000000-0000-0000-0000-0000000000a2', 'U13', 2026),
  ('00000000-0000-0000-0000-000000000cb1', '00000000-0000-0000-0000-0000000000b1', 'U13', 2026);

insert into public.players (id, club_id, first_name, last_name) values
  ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000a1', 'Uno', 'P'),
  ('00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000a1', 'Dos', 'P'),
  ('00000000-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-0000000000a1', 'Tres', 'P'),
  ('00000000-0000-0000-0000-0000000000f4', '00000000-0000-0000-0000-0000000000a2', 'Cuatro', 'P'),
  ('00000000-0000-0000-0000-0000000000f5', '00000000-0000-0000-0000-0000000000b1', 'Cinco', 'P');

insert into public.category_players (id, category_id, player_id, joined_on) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-000000000ca1', '00000000-0000-0000-0000-0000000000f1', '2026-03-01'),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-000000000ca1', '00000000-0000-0000-0000-0000000000f2', '2026-03-01'),
  ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-000000000ca1', '00000000-0000-0000-0000-0000000000f3', '2026-03-10'),
  ('00000000-0000-0000-0000-0000000000d4', '00000000-0000-0000-0000-000000000ca2', '00000000-0000-0000-0000-0000000000f4', '2026-03-01'),
  ('00000000-0000-0000-0000-0000000000d5', '00000000-0000-0000-0000-000000000cb1', '00000000-0000-0000-0000-0000000000f5', '2026-03-01');

insert into public.sessions (id, category_id, held_on) values
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-000000000ca1', '2026-03-14'),
  ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-000000000ca1', '2026-03-21'),
  ('00000000-0000-0000-0000-0000000000e4', '00000000-0000-0000-0000-000000000ca2', '2026-03-14'),
  ('00000000-0000-0000-0000-0000000000e5', '00000000-0000-0000-0000-000000000cb1', '2026-03-14');

insert into public.attendances (session_id, player_id) values
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000f1'),
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000f3'),
  ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000f1'),
  ('00000000-0000-0000-0000-0000000000e4', '00000000-0000-0000-0000-0000000000f4'),
  ('00000000-0000-0000-0000-0000000000e5', '00000000-0000-0000-0000-0000000000f5');

-- Estructura
select has_trigger('public', 'players', 'players_protect_delete', 'trigger de borrado en players');
select has_trigger(
  'public', 'category_players', 'category_players_protect_delete',
  'trigger de borrado en category_players'
);
select has_trigger(
  'public', 'category_players', 'category_players_validate_attendances',
  'trigger de fechas en category_players'
);
select has_trigger(
  'public', 'sessions', 'sessions_validate_attendances',
  'trigger de fecha en sessions'
);

-- Actuar como A.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000000a"}';

-- RN-05: borrar (AC1)
select throws_ok(
  $$ delete from public.players where id = '00000000-0000-0000-0000-0000000000f1' $$,
  'AT001', 'Tiene asistencias: dalo de baja',
  'no se borra una persona con asistencias'
);
select throws_ok(
  $$ select public.delete_category_player('00000000-0000-0000-0000-0000000000d1') $$,
  'AT001', 'Tiene asistencias: dalo de baja',
  'no se borra una pertenencia con asistencias'
);
select lives_ok(
  $$ select public.delete_category_player('00000000-0000-0000-0000-0000000000d2') $$,
  'una pertenencia sin asistencias se borra'
);
select is_empty(
  $$ select 1 from public.players where id = '00000000-0000-0000-0000-0000000000f2' $$,
  'y la persona sin otras pertenencias también'
);

-- RN-03: fechas de la pertenencia (AC2)
select throws_ok(
  $$ update public.category_players set left_on = '2026-03-20'
     where id = '00000000-0000-0000-0000-0000000000d1' $$,
  'AT002', 'Hay asistencias fuera de esas fechas',
  'una baja anterior a la última asistencia se rechaza'
);
select lives_ok(
  $$ update public.category_players set left_on = '2026-03-21'
     where id = '00000000-0000-0000-0000-0000000000d1' $$,
  'una baja el día de la última asistencia se acepta'
);
select throws_ok(
  $$ update public.category_players set joined_on = '2026-03-15'
     where id = '00000000-0000-0000-0000-0000000000d3' $$,
  'AT002', 'Hay asistencias fuera de esas fechas',
  'un alta posterior a una asistencia se rechaza'
);
select throws_ok(
  $$ update public.category_players set left_on = '2026-03-09'
     where id = '00000000-0000-0000-0000-0000000000d3' $$,
  '23514', null,
  'una baja anterior al alta sigue respondiendo el check (23514)'
);
select lives_ok(
  $$ update public.players set first_name = 'Tresito'
     where id = '00000000-0000-0000-0000-0000000000f3' $$,
  'cambiar el nombre de alguien con asistencias se acepta'
);

-- RN-03: fecha de la clase (AC3)
select throws_ok(
  $$ update public.sessions set held_on = '2026-03-05'
     where id = '00000000-0000-0000-0000-0000000000e1' $$,
  'AT002', 'Hay asistencias fuera de esas fechas',
  'mover una clase a una fecha en que un presente no estaba se rechaza'
);
select throws_ok(
  $$ update public.sessions set held_on = '2027-03-14'
     where id = '00000000-0000-0000-0000-0000000000e1' $$,
  '23514', null,
  'fuera de la temporada sigue respondiendo 23514'
);
select lives_ok(
  $$ update public.sessions set held_on = '2026-03-12'
     where id = '00000000-0000-0000-0000-0000000000e1' $$,
  'mover una clase a una fecha en que todos los presentes estaban se acepta'
);
select results_eq(
  $$ select held_on::text from public.sessions where id = '00000000-0000-0000-0000-0000000000e1' $$,
  $$ values ('2026-03-12') $$,
  'la clase quedó en la fecha nueva'
);

-- RN-07: las cascadas no se frenan.
select lives_ok(
  $$ delete from public.categories where id = '00000000-0000-0000-0000-000000000ca1' $$,
  'borrar una categoría con asistencias se acepta'
);
select is_empty(
  $$ select 1 from public.attendances a
     join public.sessions s on s.id = a.session_id
     where s.category_id = '00000000-0000-0000-0000-000000000ca1' $$,
  'y borra sus clases y asistencias'
);
select is_empty(
  $$ select 1 from public.category_players
     where category_id = '00000000-0000-0000-0000-000000000ca1' $$,
  'y sus pertenencias'
);
select lives_ok(
  $$ delete from public.clubs where id = '00000000-0000-0000-0000-0000000000a2' $$,
  'borrar un club con asistencias se acepta'
);
select is_empty(
  $$ select 1 from public.players where club_id = '00000000-0000-0000-0000-0000000000a2' $$,
  'y borra sus jugadores'
);

-- Borrar el usuario B (como postgres: lo hace Supabase Auth) borra su club con asistencias.
reset role;
select lives_ok(
  $$ delete from auth.users where id = '00000000-0000-0000-0000-00000000000b' $$,
  'borrar un usuario con asistencias se acepta'
);
select is_empty(
  $$ select 1 from public.attendances where player_id = '00000000-0000-0000-0000-0000000000f5' $$,
  'y borra sus asistencias'
);

select * from finish();
rollback;
