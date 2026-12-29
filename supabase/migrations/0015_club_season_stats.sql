-- Resumen de temporada del club (US-406) y una sola definición de "clase dada" (D-45).
--
-- "create or replace view" cambia la consulta sin borrar la vista (de unas dependen otras). Sólo
-- permite agregar columnas al final, y hay que repetir security_invoker: si no, se pierde.

-- Clases dadas: las únicas que cuentan, en los conteos y en los porcentajes. Todas las vistas
-- leen de acá, así la regla está escrita una sola vez en la base (en la app: heldSessions).
create or replace view public.held_sessions
with (security_invoker = true) as
select s.id, s.category_id, s.held_on
from public.sessions s
-- El "hoy" es el de Argentina (el servidor corre en UTC). exists y no join: una clase con varios
-- presentes tiene que salir una sola vez.
where s.held_on <= (now() at time zone 'America/Argentina/Buenos_Aires')::date
  and exists (select 1 from public.attendances a where a.session_id = s.id);

-- Igual que en 0012, pero sobre las clases dadas: el filtro de fechas ya no hace falta acá.
create or replace view public.player_attendance
with (security_invoker = true) as
select
  s.category_id,
  s.id as session_id,
  s.held_on,
  cp.player_id,
  a.player_id is not null as present
from public.held_sessions s
join public.category_players cp
  on cp.category_id = s.category_id
  and daterange(cp.joined_on, cp.left_on, '[]') @> s.held_on
left join public.attendances a
  on a.session_id = s.id and a.player_id = cp.player_id;

-- Las tres que siguen: igual que en 0012, contando clases dadas en vez de cargadas.
create or replace view public.category_monthly_stats
with (security_invoker = true) as
select
  c.id as category_id,
  c.club_id,
  c.season_year,
  m.month,
  coalesce(p.active, 0) as active,
  coalesce(p.on_trial, 0) as on_trial,
  coalesce(p.new, 0) as new,
  coalesce(p.left_count, 0) as left_count,
  coalesce(p.dropped_trials, 0) as dropped_trials,
  coalesce(s.sessions, 0) as sessions,
  coalesce(a.present, 0) as present,
  coalesce(a.applicable, 0) as applicable
from public.categories c
cross join lateral (
  select make_date(c.season_year, n, 1) as month from generate_series(1, 12) as n
) m
left join lateral (
  -- distinct: quien dejó y volvió en el mismo mes es una sola persona.
  select
    count(distinct f.player_id)::int as active,
    (count(distinct f.player_id) filter (
      where f.on_trial
        and (f.confirmed_on is null or f.confirmed_on >= m.month + interval '1 month')
    ))::int as on_trial,
    (count(distinct f.player_id) filter (where f.is_new and f.joined_on >= m.month))::int as new,
    (count(*) filter (
      where f.left_on < m.month + interval '1 month' and not f.dropped_trial
    ))::int as left_count,
    (count(*) filter (
      where f.left_on < m.month + interval '1 month' and f.dropped_trial
    ))::int as dropped_trials
  from public.membership_facts f
  where f.category_id = c.id
    -- Activo en el mes: alta hasta el último día y baja (si hay) desde el primero.
    and f.joined_on < m.month + interval '1 month'
    and (f.left_on is null or f.left_on >= m.month)
) p on true
left join lateral (
  select count(*)::int as sessions
  from public.held_sessions s
  where s.category_id = c.id
    and s.held_on >= m.month
    and s.held_on < m.month + interval '1 month'
) s on true
left join lateral (
  select (count(*) filter (where pa.present))::int as present, count(*)::int as applicable
  from public.player_attendance pa
  where pa.category_id = c.id
    and pa.held_on >= m.month
    and pa.held_on < m.month + interval '1 month'
) a on true;

create or replace view public.category_season_stats
with (security_invoker = true) as
select
  c.id as category_id,
  c.club_id,
  c.name,
  c.season_year,
  p.players,
  p.new,
  p.left_count,
  s.sessions,
  a.present,
  a.applicable
from public.categories c
cross join lateral (
  select
    count(distinct f.player_id)::int as players,
    (count(distinct f.player_id) filter (where f.is_new))::int as new,
    (count(*) filter (where f.left_on is not null and not f.dropped_trial))::int as left_count
  from public.membership_facts f
  where f.category_id = c.id
) p
cross join lateral (
  select count(*)::int as sessions from public.held_sessions s where s.category_id = c.id
) s
cross join lateral (
  select (count(*) filter (where pa.present))::int as present, count(*)::int as applicable
  from public.player_attendance pa
  where pa.category_id = c.id
) a;

-- Suma la asistencia del club, al final por la regla de "create or replace".
create or replace view public.club_monthly_stats
with (security_invoker = true) as
select
  y.club_id,
  y.season_year,
  m.month,
  p.active,
  p.new,
  p.left_count,
  s.sessions,
  a.present,
  a.applicable
from (select distinct club_id, season_year from public.categories) y
cross join lateral (
  select make_date(y.season_year, n, 1) as month from generate_series(1, 12) as n
) m
cross join lateral (
  select
    count(distinct f.player_id)::int as active,
    (count(distinct f.player_id) filter (where f.is_new and f.joined_on >= m.month))::int as new,
    (count(distinct f.player_id) filter (
      where f.left_on < m.month + interval '1 month' and not f.dropped_trial
    ))::int as left_count
  from public.membership_facts f
  where f.club_id = y.club_id
    and f.season_year = y.season_year
    and f.joined_on < m.month + interval '1 month'
    and (f.left_on is null or f.left_on >= m.month)
) p
cross join lateral (
  select count(*)::int as sessions
  from public.held_sessions s
  join public.categories c on c.id = s.category_id
  where c.club_id = y.club_id
    and s.held_on >= m.month
    and s.held_on < m.month + interval '1 month'
) s
cross join lateral (
  select (count(*) filter (where pa.present))::int as present, count(*)::int as applicable
  from public.player_attendance pa
  join public.categories c on c.id = pa.category_id
  where c.club_id = y.club_id
    and pa.held_on >= m.month
    and pa.held_on < m.month + interval '1 month'
) a;

-- Club × temporada entera (US-406).
create or replace view public.club_season_stats
with (security_invoker = true) as
select
  y.club_id,
  y.season_year,
  p.players,
  p.new,
  p.left_count,
  t.sessions,
  t.present,
  t.applicable
from (select distinct club_id, season_year from public.categories) y
cross join lateral (
  -- Personas distintas y no la suma de categorías: quien está en dos cuenta una vez (D-10).
  select
    count(distinct f.player_id)::int as players,
    (count(distinct f.player_id) filter (where f.is_new))::int as new,
    (count(distinct f.player_id) filter (
      where f.left_on is not null and not f.dropped_trial
    ))::int as left_count
  from public.membership_facts f
  where f.club_id = y.club_id
    and f.season_year = y.season_year
) p
cross join lateral (
  -- Esto sí se puede sumar entre categorías: cada clase es de una sola.
  select
    sum(cs.sessions)::int as sessions,
    sum(cs.present)::int as present,
    sum(cs.applicable)::int as applicable
  from public.category_season_stats cs
  where cs.club_id = y.club_id and cs.season_year = y.season_year
) t;

-- Privilegios explícitos (ver 0002). Sólo lectura. Las reemplazadas conservan los suyos.
revoke all on table public.held_sessions, public.club_season_stats from anon, authenticated;
grant select on table public.held_sessions, public.club_season_stats to authenticated;
