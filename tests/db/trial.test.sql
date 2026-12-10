-- Tests de base (pgTAP) de la prueba (US-305): clubs.trial_sessions y players.started_on_trial.
-- Correr: npx supabase test db tests/db
begin;

select plan(14);

-- Arrange (como postgres, sin RLS). A: club a1 con la categoría c1 2026.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local');

insert into public.clubs (id, coach_id, name) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000000a', 'Club A1');

insert into public.categories (id, club_id, name, season_year) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a1', 'U13', 2026);

-- Estructura
select col_type_is('public', 'clubs', 'trial_sessions', 'smallint',
  'clubs.trial_sessions es smallint');
select col_not_null('public', 'clubs', 'trial_sessions', 'clubs.trial_sessions es not null');
select is(
  (select trial_sessions from public.clubs where id = '00000000-0000-0000-0000-0000000000a1'),
  0::smallint,
  'AC1: por defecto el club no usa prueba (trial_sessions = 0)'
);
select col_type_is('public', 'players', 'started_on_trial', 'boolean',
  'players.started_on_trial es boolean');
select col_not_null('public', 'players', 'started_on_trial',
  'players.started_on_trial es not null');

-- Actuar como A.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-00000000000a"}';

-- check entre 0 y 20
select lives_ok(
  $$ update public.clubs set trial_sessions = 0 where id = '00000000-0000-0000-0000-0000000000a1' $$,
  'trial_sessions = 0 se acepta'
);
select lives_ok(
  $$ update public.clubs set trial_sessions = 20 where id = '00000000-0000-0000-0000-0000000000a1' $$,
  'trial_sessions = 20 se acepta (y authenticated puede actualizarla)'
);
select is(
  (select trial_sessions from public.clubs where id = '00000000-0000-0000-0000-0000000000a1'),
  20::smallint,
  'el update de A quedó guardado'
);
select throws_ok(
  $$ update public.clubs set trial_sessions = -1 where id = '00000000-0000-0000-0000-0000000000a1' $$,
  '23514', null,
  'trial_sessions = -1 viola el check'
);
select throws_ok(
  $$ update public.clubs set trial_sessions = 21 where id = '00000000-0000-0000-0000-0000000000a1' $$,
  '23514', null,
  'trial_sessions = 21 viola el check'
);

-- started_on_trial: default false; create_player guarda la marca (D-30).
-- Crear y leer en sentencias separadas: una sentencia no ve las filas que inserta ella misma.
do $$ begin
  perform public.create_player('00000000-0000-0000-0000-0000000000c1', 'Sin', 'Marca',
    null, '2026-04-01');
  perform public.create_player('00000000-0000-0000-0000-0000000000c1', 'Viene', 'Aprobar',
    null, '2026-04-01', null, null, true);
end $$;
select is(
  (select started_on_trial from public.players where first_name = 'Sin'),
  false,
  'create_player sin la marca: started_on_trial = false (default)'
);
select is(
  (select started_on_trial from public.players where first_name = 'Viene'),
  true,
  'create_player con p_started_on_trial = true guarda la marca'
);
select lives_ok(
  $$ insert into public.players (club_id, first_name, last_name)
     values ('00000000-0000-0000-0000-0000000000a1', 'Directo', 'X') $$,
  'un insert directo en players no necesita la marca'
);
select is(
  (select started_on_trial from public.players where first_name = 'Directo'),
  false,
  'started_on_trial tiene default false'
);

select * from finish();
rollback;
