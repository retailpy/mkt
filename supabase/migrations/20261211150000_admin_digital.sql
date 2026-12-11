-- v475 · Alyssa pasa a ser «Admin digital»: sigue con el rol Admin total en la base (autoriza y confirma todo lo de Diseño
-- gráfico y CM, recibe sus avisos, usuarios y permisos), pero queda afuera de Administración de Marketing: no lee ni guarda
-- s:ADM_JOBS, s:ADM_EVENTS, s:ADM_FOTOS, s:ADM_FACT, s:ADM_PROV ni los precios (s:ADM_PROV_PRE), y sale del grupo de chat de
-- Administración (que pasa a ser del rol Administración + Fede). Se parte de la función que estaba en la base (v474, 11/12/2026);
-- los únicos cambios son esas dos líneas. Para devolverle el acceso: sacar «m.person_id is distinct from 'alyssa'» de las dos
-- líneas y volver a sumarla al grupo (o a 'Admin total' en roles).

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
    when p_key = 's:ADM_PROV_PRE' then exists (select 1 from public.members m where m.user_id = auth.uid() and m.active and ((m.role = 'Admin total' and m.person_id is distinct from 'alyssa') or m.role = 'Admin' or (m.role = 'Administración' and m.person_id = 'marlene')))
    when p_key in ('s:ADM_JOBS', 's:ADM_EVENTS', 's:ADM_FOTOS', 's:ADM_FACT', 's:ADM_PROV') then exists (select 1 from public.members m where m.user_id = auth.uid() and m.active and ((m.role = 'Admin total' and m.person_id is distinct from 'alyssa') or m.role in ('Admin', 'Administración')))
    else p_key like 's:%'
  end
$function$;

-- El grupo de chat de Administración: en vez de «todos los Admin total», el rol Administración y los Admin total que no son
-- Admin digital (hoy, Fede). Solo si todavía tiene 'Admin total' en roles.
update public.app_state s
set data = (
    select jsonb_agg(case when e->>'id' = 'adm' then
        jsonb_set(jsonb_set(e, '{roles}', coalesce((select jsonb_agg(r) from jsonb_array_elements(coalesce(e->'roles', '[]'::jsonb)) r where r <> '"Admin total"'::jsonb), '[]'::jsonb)),
          '{members}', (select coalesce(jsonb_agg(distinct x), '[]'::jsonb) from (
              select jsonb_array_elements(coalesce(e->'members', '[]'::jsonb)) x
              union select to_jsonb(m.person_id) from public.members m where m.active and m.role = 'Admin total' and m.person_id is distinct from 'alyssa') q))
      else e end order by i)
    from jsonb_array_elements(s.data) with ordinality t(e, i)),
  version = s.version + 1, updated_at = now()
where s.key = 's:CHAT_GROUPS' and jsonb_typeof(s.data) = 'array'
  and exists (select 1 from jsonb_array_elements(s.data) e where e->>'id' = 'adm' and coalesce(e->'roles', '[]'::jsonb) ? 'Admin total');
