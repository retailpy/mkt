-- v516 · Publicado y alcance: las ventas por producto (s:VENTAS_PROD) y los códigos de cada publicación (s:PUB_VENTA) las leen
-- y las guardan solo Admin total y Admin. Es la misma regla que ya tiene el Resumen ejecutivo: se suman las dos claves a esa lista.
-- Se parte de la función tal como está en la base y, si esa línea no es la esperada, no se cambia nada.
do $mig$
declare
  def text := pg_get_functiondef('private.can_access_state(text, jsonb)'::regprocedure);
  a text := $a$when p_key in ('s:AGENTS', 's:AGENT_CHAT', 's:CRONOGRAMA', 's:RESUMEN_EJEC') then$a$;
  b text := $b$when p_key in ('s:AGENTS', 's:AGENT_CHAT', 's:CRONOGRAMA', 's:RESUMEN_EJEC', 's:PUB_VENTA', 's:VENTAS_PROD') then$b$;
begin
  if position(b in def) > 0 then return; end if;
  if (length(def) - length(replace(def, a, ''))) / length(a) <> 1 then
    raise exception 'can_access_state no tiene la línea esperada: revisar a mano';
  end if;
  execute replace(def, a, b);
end $mig$;
