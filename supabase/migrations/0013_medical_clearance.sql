-- Apto médico (US-702, RN-13, D-39): sólo el vencimiento. "Tiene apto" se calcula al leer
-- (src/domain/players.ts), así nunca queda desactualizado. null = sin apto.
alter table public.players
  add column medical_cleared_until date;

-- create_player suma el dato (ver 0007: cambiar los parámetros obliga a borrar y crear de nuevo,
-- y a repetir los grants). Con default null, quien la llame sin él sigue andando.
drop function public.create_player(uuid, text, text, smallint, date, text, text, boolean);

create function public.create_player(
  p_category_id           uuid,
  p_first_name            text,
  p_last_name             text,
  p_birth_year            smallint,
  p_joined_on             date,
  p_guardian_name         text default null,
  p_guardian_phone        text default null,
  p_started_on_trial      boolean default false,
  p_medical_cleared_until date default null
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
    (club_id, first_name, last_name, birth_year, guardian_name, guardian_phone, started_on_trial,
     medical_cleared_until)
    values (v_club_id, p_first_name, p_last_name, p_birth_year, p_guardian_name, p_guardian_phone,
            coalesce(p_started_on_trial, false), p_medical_cleared_until)
    returning id into v_player_id;

  insert into public.category_players (category_id, player_id, joined_on)
    values (p_category_id, v_player_id, p_joined_on);

  return v_player_id;
end;
$$;

revoke execute on function
  public.create_player(uuid, text, text, smallint, date, text, text, boolean, date)
  from public, anon;
grant execute on function
  public.create_player(uuid, text, text, smallint, date, text, text, boolean, date)
  to authenticated;
