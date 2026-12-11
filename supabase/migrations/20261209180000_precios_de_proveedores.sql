-- v474 · Los precios de los proveedores (los asientos de SAP con su monto) pasan a una clave aparte, s:ADM_PROV_PRE
-- ({ idProveedor: [{ a:asiento, m:monto, c:cuenta, t:texto }] }), que solo leen y guardan Admin total, Admin y Marlene
-- (rol Administración, person_id 'marlene'). La lista de proveedores (s:ADM_PROV) la siguen viendo Admin total, Admin y
-- Administración, pero sin los montos. Se parte de la función que estaba en la base (09/12/2026, con s:ADM_PROV); el único
-- cambio es la línea de s:ADM_PROV_PRE. No se pierde ningún dato: los asientos se copian a la clave nueva antes de sacarlos.

create or replace function private.can_access_state(p_key text, p_data jsonb)
 returns boolean
 language sql
 stable security definer
 set search_path to ''
as $function$
  select case
    when private.my_person_id() is null then false
    when private.is_revisor() then p_key in ('s:PEOPLE', 's:APP_FLAGS', 's:PRESENCE', 's:INBOX_DONE', 's:META_INBOX', 's:META_DM', 's:META_DM_LOG', 's:META_IG_ACT', 's:META_POSTS')
    when private.is_comercial() then p_key in ('s:PEOPLE', 's:APP_FLAGS', 's:PRESENCE', 's:PEDIDOS_COM', 's:COMERCIAL', 's:META_FOLLOWERS', 's:META_DEMO', 's:META_POSTS', 's:CAMP_FOLDERS', 's:APP_VIDEO')
    when p_key like 'notes:%' or p_key like 'prompts:%' or p_key like 'comchk:%' then split_part(p_key, ':', 2) = private.my_person_id()
    when p_key like 'thread:%' then not private.no_chat() and private.my_person_id() in (p_data->>'a', p_data->>'b')
    when p_key like 'chat:%' then not private.no_chat() and exists (
      select 1
      from public.app_state g
      cross join lateral jsonb_array_elements(case when jsonb_typeof(g.data) = 'array' then g.data else '[]'::jsonb end) e
      where g.key = 's:CHAT_GROUPS'
        and e->>'id' = substr(p_key, 6)
        and (
          coalesce((e->>'all')::boolean, false)
          or coalesce(e->'members', '[]'::jsonb) ? private.my_person_id()
          or exists (select 1 from public.members m where m.user_id = auth.uid() and m.active and coalesce(e->'roles', '[]'::jsonb) ? m.role)
        )
    )
    when p_key in ('s:SUGGESTIONS', 's:SURVEYS') then private.is_admin_total() and private.my_person_id() = 'fede'
    when p_key = 's:DRAFTS' then private.is_admin_total()
    when p_key = 's:INFLUENCERS' then exists (select 1 from public.members m where m.user_id = auth.uid() and m.active and m.role in ('Admin total', 'CM'))
    when p_key in ('s:META_INBOX', 's:RECLAMOS', 's:ESCRACHES', 's:META_DM', 's:META_DM_LOG', 's:META_IG_ACT') then exists (select 1 from public.members m where m.user_id = auth.uid() and m.active and m.role in ('Admin total', 'Admin', 'CM'))
    when p_key in ('s:AGENTS', 's:AGENT_CHAT', 's:CRONOGRAMA', 's:RESUMEN_EJEC') then exists (select 1 from public.members m where m.user_id = auth.uid() and m.active and m.role in ('Admin total', 'Admin'))
    when p_key = 's:SEGUIMIENTO' then private.is_admin_total() or (
      exists (select 1 from public.members m where m.user_id = auth.uid() and m.active and m.role = 'Admin')
      and exists (
        select 1 from public.app_state a
        where a.key = 's:SEG_ACCESS' and jsonb_typeof(a.data) = 'array' and a.data ? private.my_person_id()
      )
    )
    when p_key = 's:ADM_PROV_PRE' then exists (select 1 from public.members m where m.user_id = auth.uid() and m.active and (m.role in ('Admin total', 'Admin') or (m.role = 'Administración' and m.person_id = 'marlene')))
    when p_key in ('s:ADM_JOBS', 's:ADM_EVENTS', 's:ADM_FOTOS', 's:ADM_FACT', 's:ADM_PROV') then exists (select 1 from public.members m where m.user_id = auth.uid() and m.active and m.role in ('Admin total', 'Admin', 'Administración'))
    else p_key like 's:%'
  end
$function$;

-- Los asientos que hoy están dentro de cada proveedor, a la clave nueva (si ya existe, no se toca).
insert into public.app_state (key, data)
select 's:ADM_PROV_PRE', coalesce(jsonb_object_agg(e->>'id', e->'reg') filter (where jsonb_typeof(e->'reg') = 'array'), '{}'::jsonb)
from public.app_state s cross join lateral jsonb_array_elements(case when jsonb_typeof(s.data) = 'array' then s.data else '[]'::jsonb end) e
where s.key = 's:ADM_PROV'
on conflict (key) do nothing;

-- Y se sacan de la lista de proveedores (solo si quedaron copiados).
update public.app_state p
set data = (select jsonb_agg(e - 'reg' order by i) from jsonb_array_elements(p.data) with ordinality t(e, i)), version = p.version + 1, updated_at = now()
where p.key = 's:ADM_PROV' and jsonb_typeof(p.data) = 'array'
  and exists (select 1 from jsonb_array_elements(p.data) e where e ? 'reg')
  and exists (select 1 from public.app_state q where q.key = 's:ADM_PROV_PRE' and jsonb_typeof(q.data) = 'object'
    and not exists (select 1 from jsonb_array_elements(p.data) e where jsonb_typeof(e->'reg') = 'array' and q.data->(e->>'id') is distinct from e->'reg'));
