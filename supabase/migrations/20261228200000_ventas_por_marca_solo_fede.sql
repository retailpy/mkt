-- v520 · Ventas y redes por marca (dentro de Publicado y alcance): s:VENTAS_DIA la lee y la guarda solo Fede, igual que las otras
-- dos claves de esa ventana. Se parte de la función tal como está en la base y, si la línea no es la esperada, no se cambia nada.
do $mig$
declare
  def text := pg_get_functiondef('private.can_access_state(text, jsonb)'::regprocedure);
  a text := $q$'s:PUB_VENTA', 's:VENTAS_PROD') then private.is_admin_total() and private.my_person_id() = 'fede'$q$;
  b text := $q$'s:PUB_VENTA', 's:VENTAS_PROD', 's:VENTAS_DIA') then private.is_admin_total() and private.my_person_id() = 'fede'$q$;
begin
  if position(b in def) > 0 then return; end if;
  if position(a in def) = 0 then raise exception 'can_access_state no tiene la línea esperada: revisar a mano'; end if;
  execute replace(def, a, b);
end $mig$;
