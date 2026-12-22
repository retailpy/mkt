-- Tendencias y competencia para otra app (/api/referentes?set=export). Solo lectura y solo estas tres filas: publicaciones
-- públicas de otros supermercados (s:META_REFS) y las notas de Tendencias. Misma clave que read_meta (INGEST_KEY de Vercel).
create or replace function public.read_export(p_secret text)
returns jsonb language plpgsql stable security definer set search_path to ''
as $function$
begin
  if not exists (
    select 1 from private.ingest_keys
    where name = 'meta' and key_hash = encode(extensions.digest(coalesce(p_secret, ''), 'sha256'), 'hex')
  ) then
    raise exception 'no autorizado';
  end if;
  return jsonb_build_object(
    'refs', (select data from public.app_state where key = 's:META_REFS'),
    'cm', (select data from public.app_state where key = 'cache:trends:cm'),
    'dg', (select data from public.app_state where key = 'cache:trends:dg'));
end $function$;
revoke execute on function public.read_export(text) from public;
grant execute on function public.read_export(text) to anon;
