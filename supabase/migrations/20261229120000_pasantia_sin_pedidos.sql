-- v522 · Pasantía sin Pedido Comercial (pedido: «pedido de comercial no ingresan los de pasantía, solo ver los excel y banco de
-- imágenes»). Deja de leer s:PEDIDOS_COM y los archivos de los pedidos (com/…). Se cambia solo esa línea de la función tal como
-- está en la base; si no está como se espera, no se cambia nada.
do $mig$
declare
  def text := pg_get_functiondef('private.can_access_state(text, jsonb)'::regprocedure);
  a text := $q$when private.is_pasantia() then p_key in ('s:PEOPLE', 's:APP_FLAGS', 's:PRESENCE', 's:COMERCIAL', 's:PEDIDOS_COM', 's:BANCO_DATOS', 's:BANCO_DRIVE', 's:BANCO_FOTOS', 's:BANCO_CONEX')$q$;
  b text := $q$when private.is_pasantia() then p_key in ('s:PEOPLE', 's:APP_FLAGS', 's:PRESENCE', 's:COMERCIAL', 's:BANCO_DATOS', 's:BANCO_DRIVE', 's:BANCO_FOTOS', 's:BANCO_CONEX')$q$;
begin
  if position(b in def) > 0 then return; end if;
  if position(a in def) = 0 then raise exception 'can_access_state no tiene la línea esperada: revisar a mano'; end if;
  execute replace(def, a, b);
end $mig$;

drop policy if exists "material: pasantía solo banco y pedidos (ver)" on storage.objects;
drop policy if exists "material: pasantía solo banco (ver)" on storage.objects;
create policy "material: pasantía solo banco (ver)" on storage.objects as restrictive for select to public
  using ((bucket_id <> 'material') or (not private.is_pasantia()) or (name like 'banco/%'));
