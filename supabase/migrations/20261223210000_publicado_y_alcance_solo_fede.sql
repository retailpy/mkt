-- v517 · Publicado y alcance: solo Fede (pedido de Fede). Las dos claves pasan de la lista de Admin a la de Encuestas y
-- Sugerencias. Se parte de la función tal como está en la base y, si las líneas no son las esperadas, no se cambia nada.
do $mig$
declare
  def text := pg_get_functiondef('private.can_access_state(text, jsonb)'::regprocedure);
  a1 text := $q$'s:RESUMEN_EJEC', 's:PUB_VENTA', 's:VENTAS_PROD') then$q$;
  b1 text := $q$'s:RESUMEN_EJEC') then$q$;
  a2 text := $q$when p_key in ('s:SUGGESTIONS', 's:SURVEYS') then private.is_admin_total() and private.my_person_id() = 'fede'$q$;
  b2 text := $q$when p_key in ('s:SUGGESTIONS', 's:SURVEYS', 's:PUB_VENTA', 's:VENTAS_PROD') then private.is_admin_total() and private.my_person_id() = 'fede'$q$;
begin
  if position(b2 in def) > 0 then return; end if;
  if position(a1 in def) = 0 or position(a2 in def) = 0 then
    raise exception 'can_access_state no tiene las líneas esperadas: revisar a mano';
  end if;
  execute replace(replace(def, a1, b1), a2, b2);
end $mig$;
