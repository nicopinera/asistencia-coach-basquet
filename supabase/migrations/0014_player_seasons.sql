-- Trayectoria del jugador (US-405) y buscador de personas del club.

-- Una fila por pertenencia: quien dejó y volvió a la misma categoría tiene dos. Cada clase va al
-- tramo que incluye su fecha: unir sólo por jugador y categoría la contaría en los dos.
create view public.player_seasons
with (security_invoker = true) as
select
  cp.id,
  cp.player_id,
  c.club_id,
  c.id as category_id,
  c.name as category_name,
  c.season_year,
  cp.joined_on,
  cp.left_on,
  -- count(columna) no cuenta los null del left join: sin clases da 0. count(*) daría 1.
  (count(pa.session_id) filter (where pa.present))::int as present,
  count(pa.session_id)::int as applicable
from public.category_players cp
join public.categories c on c.id = cp.category_id
left join public.player_attendance pa
  on pa.category_id = cp.category_id
  and pa.player_id = cp.player_id
  and daterange(cp.joined_on, cp.left_on, '[]') @> pa.held_on
group by cp.id, c.id;

-- Para que "perez" encuentre a "Pérez": ilike ignora mayúsculas, pero no acentos.
create extension if not exists unaccent with schema extensions;

-- Personas del club cuyo apellido contiene el texto (vacío = todas), con sus categorías sin baja
-- en esa temporada. strpos y no ilike: "%" y "_" se buscan como cualquier otro carácter.
create function public.search_club_players(
  p_club_id     uuid,
  p_season_year integer,
  p_last_name   text
)
returns table (
  id         uuid,
  first_name text,
  last_name  text,
  categories text[]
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
    array(
      select c.name
      from public.category_players cp
      join public.categories c on c.id = cp.category_id
      where cp.player_id = p.id
        and cp.left_on is null
        and c.season_year = p_season_year
      order by c.name
    )
  from public.players p
  where p.club_id = p_club_id
    and strpos(
      lower(extensions.unaccent(p.last_name)),
      lower(extensions.unaccent(btrim(p_last_name)))
    ) > 0
  order by p.last_name, p.first_name, p.id;
$$;

-- Privilegios explícitos (ver 0002). Sólo lectura.
revoke all on table public.player_seasons from anon, authenticated;
grant select on table public.player_seasons to authenticated;

revoke execute on function public.search_club_players(uuid, integer, text) from public, anon;
grant execute on function public.search_club_players(uuid, integer, text) to authenticated;
