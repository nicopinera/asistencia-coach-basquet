-- Jugadores en prueba (US-305, RN-11, D-28, D-30). El estado (en prueba / confirmado) NO se
-- guarda: se calcula con las presencias (src/domain/trial.ts). Así, cambiar N recalcula a todos
-- los jugadores del club, incluso hacia atrás (AC6). Acá sólo van los dos datos de entrada.

-- N del club: cantidad de clases presentes para dejar de estar en prueba. 0 = el club no usa
-- prueba (AC1). Mismo rango que parseTrialSessions en src/domain/trial.ts.
alter table public.clubs
  add column trial_sessions smallint not null default 0,
  add constraint clubs_trial_sessions_check check (trial_sessions between 0 and 20);

-- Marca "Viene a probar" del alta (D-30). Es de la persona, no de la pertenencia: la prueba vale
-- en todas las categorías del club. Default false: el plantel que ya venía no queda en prueba.
alter table public.players
  add column started_on_trial boolean not null default false;

-- Grants y RLS no cambian: 0002 y 0004 dan update sobre la tabla entera (todas sus columnas) a
-- authenticated, y las políticas ya limitan las filas a los clubes propios.

-- create_player suma la marca (ver 0007: cambiar los parámetros obliga a borrar y crear de nuevo,
-- y a repetir los grants). Con default false, quien la llame sin la marca sigue andando.
drop function public.create_player(uuid, text, text, smallint, date, text, text);

create function public.create_player(
  p_category_id      uuid,
  p_first_name       text,
  p_last_name        text,
  p_birth_year       smallint,
  p_joined_on        date,
  p_guardian_name    text default null,
  p_guardian_phone   text default null,
  p_started_on_trial boolean default false
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_club_id uuid;
  v_player_id uuid;
begin
  select club_id into v_club_id from public.categories where id = p_category_id;
  if not found then
    raise exception 'La categoría no existe' using errcode = '42501';
  end if;

  insert into public.players
    (club_id, first_name, last_name, birth_year, guardian_name, guardian_phone, started_on_trial)
    values (v_club_id, p_first_name, p_last_name, p_birth_year, p_guardian_name, p_guardian_phone,
            coalesce(p_started_on_trial, false))
    returning id into v_player_id;

  insert into public.category_players (category_id, player_id, joined_on)
    values (p_category_id, v_player_id, p_joined_on);

  return v_player_id;
end;
$$;

revoke execute on function
  public.create_player(uuid, text, text, smallint, date, text, text, boolean)
  from public, anon;
grant execute on function
  public.create_player(uuid, text, text, smallint, date, text, text, boolean)
  to authenticated;
