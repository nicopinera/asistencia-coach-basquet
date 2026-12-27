-- Estadísticas (US-401, RN-08): todos los números salen de acá, con las definiciones de la
-- sección 2.1 del PRD. security_invoker = true: cada vista corre con los permisos de quien
-- consulta, así que la RLS de las tablas también vale a través de ellas (RN-01).

-- Una fila por jugador y clase en la que estaba activo. Las clases futuras y la de hoy sin
-- asistencia guardada no están: contarían como falta de todos (D-45). Dos pertenencias del mismo jugador
-- en una categoría no se superponen (0004), así que no hay filas repetidas.
create view public.player_attendance
with (security_invoker = true) as
select
  s.category_id,
  s.id as session_id,
  s.held_on,
  cp.player_id,
  a.player_id is not null as present
from public.sessions s
join public.category_players cp
  on cp.category_id = s.category_id
  and daterange(cp.joined_on, cp.left_on, '[]') @> s.held_on
left join public.attendances a
  on a.session_id = s.id and a.player_id = cp.player_id
where s.held_on < (now() at time zone 'America/Argentina/Buenos_Aires')::date
  or (
    s.held_on = (now() at time zone 'America/Argentina/Buenos_Aires')::date
    and exists (select 1 from public.attendances t where t.session_id = s.id)
  );

-- Cada pertenencia con lo que hace falta para contarla. Base de las tres vistas que siguen.
create view public.membership_facts
with (security_invoker = true) as
select
  f.id,
  f.category_id,
  f.club_id,
  f.season_year,
  f.player_id,
  f.joined_on,
  f.left_on,
  f.on_trial,
  f.confirmed_on,
  -- D-29: se fue cuando todavía estaba en prueba. No es abandono.
  coalesce(
    f.left_on is not null and f.on_trial
      and (f.confirmed_on is null or f.confirmed_on > f.left_on),
    false
  ) as dropped_trial,
  -- RN-09: nuevo = primera pertenencia en el club. RN-11: si dejó en la prueba y nunca la
  -- completó, no cuenta como nuevo.
  f.joined_on = f.first_joined_on
    and not (f.on_trial and f.left_on is not null and f.confirmed_on is null) as is_new
from (
  select
    cp.id,
    cp.category_id,
    c.club_id,
    c.season_year,
    cp.player_id,
    cp.joined_on,
    cp.left_on,
    p.started_on_trial and cl.trial_sessions > 0 as on_trial,
    (select min(o.joined_on) from public.category_players o where o.player_id = cp.player_id)
      as first_joined_on,
    -- Día en que llegó a N presencias en el club (en cualquier categoría); null = todavía no.
    case when p.started_on_trial and cl.trial_sessions > 0 then (
      select s.held_on
      from public.attendances a
      join public.sessions s on s.id = a.session_id
      where a.player_id = cp.player_id
      order by s.held_on
      offset cl.trial_sessions - 1
      limit 1
    ) end as confirmed_on
  from public.category_players cp
  join public.categories c on c.id = cp.category_id
  join public.clubs cl on cl.id = c.club_id
  join public.players p on p.id = cp.player_id
) f;

-- Categoría × mes: siempre los 12 meses de la temporada, también los que no tienen clases (AC2).
create view public.category_monthly_stats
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
  from public.sessions s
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

-- Categoría × temporada entera. "players" no es la suma de los meses: cada persona cuenta una vez.
create view public.category_season_stats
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
  select count(*)::int as sessions from public.sessions s where s.category_id = c.id
) s
cross join lateral (
  select (count(*) filter (where pa.present))::int as present, count(*)::int as applicable
  from public.player_attendance pa
  where pa.category_id = c.id
) a;

-- Club × mes. Personas distintas: quien está en dos categorías cuenta una vez (D-10). Las clases
-- son la suma de las de sus categorías (US-404 AC3).
create view public.club_monthly_stats
with (security_invoker = true) as
select
  y.club_id,
  y.season_year,
  m.month,
  p.active,
  p.new,
  p.left_count,
  s.sessions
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
  from public.sessions s
  join public.categories c on c.id = s.category_id
  where c.club_id = y.club_id
    and s.held_on >= m.month
    and s.held_on < m.month + interval '1 month'
) s;

-- Ranking de una categoría entre dos fechas, ambas incluidas (US-403). Es una función y no una
-- consulta a player_attendance desde la app: una temporada son más de 1000 filas y la API de
-- Supabase corta ahí sin avisar.
create function public.attendance_ranking(p_category_id uuid, p_from date, p_to date)
returns table (
  player_id  uuid,
  first_name text,
  last_name  text,
  has_left   boolean,
  present    integer,
  applicable integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    p.id,
    p.first_name,
    p.last_name,
    -- Dejó dentro del período y no volvió.
    m.has_left,
    coalesce(a.present, 0),
    coalesce(a.applicable, 0)
  from (
    select cp.player_id, bool_and(cp.left_on is not null and cp.left_on <= p_to) as has_left
    from public.category_players cp
    where cp.category_id = p_category_id
      and cp.joined_on <= p_to
      and (cp.left_on is null or cp.left_on >= p_from)
    group by cp.player_id
  ) m
  join public.players p on p.id = m.player_id
  left join (
    select
      pa.player_id,
      (count(*) filter (where pa.present))::int as present,
      count(*)::int as applicable
    from public.player_attendance pa
    where pa.category_id = p_category_id and pa.held_on between p_from and p_to
    group by pa.player_id
  ) a on a.player_id = m.player_id
  -- Porcentaje, presentes y apellido; sin clases aplicables, al final (AC2).
  order by
    a.present::numeric / a.applicable desc nulls last,
    a.present desc,
    p.last_name,
    p.first_name,
    p.id;
$$;

-- Privilegios explícitos (ver 0002). Sólo lectura.
revoke all on table
  public.player_attendance,
  public.membership_facts,
  public.category_monthly_stats,
  public.category_season_stats,
  public.club_monthly_stats
  from anon, authenticated;
grant select on table
  public.player_attendance,
  public.membership_facts,
  public.category_monthly_stats,
  public.category_season_stats,
  public.club_monthly_stats
  to authenticated;

revoke execute on function public.attendance_ranking(uuid, date, date) from public, anon;
grant execute on function public.attendance_ranking(uuid, date, date) to authenticated;
