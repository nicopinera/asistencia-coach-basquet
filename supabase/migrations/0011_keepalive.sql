-- Keepalive de Supabase Free (US-307, D-35). El workflow keepalive.yml necesita que una consulta
-- con la clave publicable (rol anon) llegue a PostgreSQL. anon no tiene GRANT sobre ninguna tabla
-- (0002 y siguientes), así que en vez de abrirle una tabla se expone sólo esta función, que no lee
-- datos. PostgREST la publica como GET /rest/v1/rpc/keepalive.
create function public.keepalive()
returns integer
language sql
stable
set search_path = ''
as $$
  select 1;
$$;

revoke execute on function public.keepalive() from public;
grant execute on function public.keepalive() to anon;
