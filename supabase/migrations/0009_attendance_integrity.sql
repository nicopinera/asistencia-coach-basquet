-- Integridad de la asistencia (US-304): corregir jugadores o clases no puede dejar asistencias
-- inconsistentes (RN-03) ni perder historial (RN-05).
--
-- Códigos de error propios: supabase-js sólo expone el SQLSTATE (error.code) y 23514 ya se usa
-- para otras reglas (temporada, mismo club, pertenencia de la asistencia). La clase "AT" no la
-- usa Postgres, así la app distingue cada caso sin leer el texto del mensaje:
--   AT001 = tiene asistencias: no se puede borrar, sólo dar de baja (RN-05);
--   AT002 = el cambio de fechas deja asistencias fuera de una pertenencia (RN-03).
--
-- RN-07: borrar un club, una categoría o el usuario borra todo en cascada, también lo que tiene
-- asistencias. Las FK "on delete cascade" borran primero la fila padre y después las hijas
-- (con un delete que dispara estos triggers). Para entonces el padre ya no existe para las
-- consultas del trigger: eso distingue una cascada de un borrado directo. En un borrado directo
-- el padre sí existe y es visible: RLS sólo deja borrar filas de clubes propios.

-- Las asistencias de una pertenencia: las del jugador en clases de esa categoría cuya fecha cae
-- dentro del período. daterange(alta, baja, '[]') incluye ambos extremos; con baja null no
-- tiene fin (igual que attendances_validate, 0006).

-- RN-05: no se borra una pertenencia con asistencias (deletePlayer → delete_category_player).
create function public.category_players_protect_delete()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- Cascada (RN-07): ya se borró la categoría, la persona o el club entero.
  if not exists (select 1 from public.categories where id = old.category_id)
     or not exists (select 1 from public.players where id = old.player_id) then
    return old;
  end if;

  if exists (
    select 1
    from public.attendances a
    join public.sessions s on s.id = a.session_id
    where a.player_id = old.player_id
      and s.category_id = old.category_id
      and daterange(old.joined_on, old.left_on, '[]') @> s.held_on
  ) then
    raise exception 'Tiene asistencias: dalo de baja'
      using errcode = 'AT001';
  end if;

  -- En un trigger before delete, devolver old deja seguir el borrado (null lo cancelaría).
  return old;
end;
$$;

create trigger category_players_protect_delete
  before delete on public.category_players
  for each row execute function public.category_players_protect_delete();

-- RN-05: no se borra una persona con asistencias en ninguna categoría.
create function public.players_protect_delete()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- Cascada (RN-07): ya se borró el club (o el usuario, que borra sus clubes).
  if not exists (select 1 from public.clubs where id = old.club_id) then
    return old;
  end if;

  if exists (select 1 from public.attendances where player_id = old.id) then
    raise exception 'Tiene asistencias: dalo de baja'
      using errcode = 'AT001';
  end if;

  return old;
end;
$$;

create trigger players_protect_delete
  before delete on public.players
  for each row execute function public.players_protect_delete();

-- RN-03 (D-22): cambiar alta, baja, categoría o persona de una pertenencia no puede dejar una
-- asistencia sin pertenencia que la cubra. Se mira cada asistencia que cubría la fila vieja:
-- sigue bien si la cubre la fila nueva o alguna otra pertenencia del jugador en esa categoría.
create function public.category_players_validate_attendances()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- Baja anterior al alta: daterange daría otro error (22000). Que responda el check
  -- category_players_dates_check (23514), como antes de esta migración.
  if new.left_on is not null and new.left_on < new.joined_on then
    return new;
  end if;

  if exists (
    select 1
    from public.attendances a
    join public.sessions s on s.id = a.session_id
    where a.player_id = old.player_id
      and s.category_id = old.category_id
      and daterange(old.joined_on, old.left_on, '[]') @> s.held_on
      -- ¿La sigue cubriendo la fila nueva?
      and not (
        new.player_id = old.player_id
        and new.category_id = old.category_id
        and daterange(new.joined_on, new.left_on, '[]') @> s.held_on
      )
      -- ¿O la cubre otra pertenencia del jugador en la categoría?
      and not exists (
        select 1
        from public.category_players cp
        where cp.id <> old.id
          and cp.player_id = old.player_id
          and cp.category_id = old.category_id
          and daterange(cp.joined_on, cp.left_on, '[]') @> s.held_on
      )
  ) then
    raise exception 'Hay asistencias fuera de esas fechas'
      using errcode = 'AT002';
  end if;

  return new;
end;
$$;

-- "update of": sólo cuando el update toca esas columnas (cambiar el nombre no lo dispara).
-- Los triggers before de una tabla corren en orden alfabético: "..._validate" (temporada y
-- club, 0004) va antes que "..._validate_attendances", así una fecha fuera de la temporada
-- sigue respondiendo 23514.
create trigger category_players_validate_attendances
  before update of joined_on, left_on, category_id, player_id on public.category_players
  for each row execute function public.category_players_validate_attendances();

-- RN-03: mover una clase de fecha (o de categoría) no puede dejar a un presente fuera de su
-- pertenencia.
create function public.sessions_validate_attendances()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- Fecha vacía: que responda el not null.
  if new.held_on is null then
    return new;
  end if;

  if exists (
    select 1
    from public.attendances a
    where a.session_id = old.id
      and not exists (
        select 1
        from public.category_players cp
        where cp.category_id = new.category_id
          and cp.player_id = a.player_id
          and daterange(cp.joined_on, cp.left_on, '[]') @> new.held_on
      )
  ) then
    raise exception 'Hay asistencias fuera de esas fechas'
      using errcode = 'AT002';
  end if;

  return new;
end;
$$;

-- Corre después de sessions_validate (0005, orden alfabético): fuera de temporada sigue
-- respondiendo 23514.
create trigger sessions_validate_attendances
  before update of held_on, category_id on public.sessions
  for each row execute function public.sessions_validate_attendances();

-- Las funciones de trigger no se llaman directo (ver 0004).
revoke execute on function
  public.category_players_protect_delete(),
  public.players_protect_delete(),
  public.category_players_validate_attendances(),
  public.sessions_validate_attendances()
  from public, anon, authenticated;
