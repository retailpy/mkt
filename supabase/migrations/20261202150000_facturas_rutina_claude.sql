-- v468 · Facturas de Administración de Marketing: la rutina de Claude (tarea programada de Claude Code, con el plan de la cuenta,
-- sin clave de la API) lee las facturas de la carpeta de Drive «Facturas Administración de Marketing» y carga lo leído en s:ADM_FACT
-- con esta función. Une por id: si la factura ya está, le suma los campos que trae (no borra los demás); si no está, la agrega al
-- final. Sube la versión de la fila (como save_state), así las apps la traen y la mezclan con lo suyo (si alguien estaba guardando,
-- su app vuelve a mezclar y no se pierde nada). Está en el esquema private: la app no la puede llamar; solo el servidor (SQL).
-- No se borra ni se cambia ningún dato existente.

create or replace function private.adm_fact_upsert(p_items jsonb)
 returns integer
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  cur jsonb;
  it jsonb;
  n integer := 0;
  i integer;
  hit boolean;
begin
  if jsonb_typeof(p_items) <> 'array' then
    raise exception 'se espera una lista de facturas';
  end if;
  select data into cur from public.app_state where key = 's:ADM_FACT' for update;
  if cur is null or jsonb_typeof(cur) <> 'array' then
    cur := '[]'::jsonb;
  end if;
  for it in select value from jsonb_array_elements(p_items) loop
    if jsonb_typeof(it) <> 'object' or coalesce(it->>'id', '') = '' then
      continue;
    end if;
    hit := false;
    for i in 0 .. jsonb_array_length(cur) - 1 loop
      if cur->i->>'id' = it->>'id' then
        cur := jsonb_set(cur, array[i::text], (cur->i) || it);
        hit := true;
        exit;
      end if;
    end loop;
    if not hit then
      cur := cur || jsonb_build_array(it);
    end if;
    n := n + 1;
  end loop;
  insert into public.app_state (key, data) values ('s:ADM_FACT', cur)
  on conflict (key) do update set data = excluded.data, version = public.app_state.version + 1, updated_at = now();
  return n;
end
$function$;

revoke all on function private.adm_fact_upsert(jsonb) from public, anon, authenticated;
