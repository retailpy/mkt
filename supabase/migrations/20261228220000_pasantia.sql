-- v521 · Rol «Pasantía»: un usuario compartido (pueden entrar dos personas a la vez) para que todos los productos de
-- Comercial tengan foto. Solo el Banco de Imágenes (ver, subir fotos, completar los datos y conectar fotos desde «Falta foto»)
-- y el área Comercial (las ofertas y los Pedidos de Comercial, solo para ver). Sin chat, sin el equipo, sin nada más.

-- 1) El rol nuevo en la lista de roles.
alter table public.members drop constraint if exists members_role_check;
alter table public.members add constraint members_role_check
  check (role = any (array['Admin total', 'Admin', 'Diseñador', 'CM', 'Revisor', 'Comercial', 'TV', 'Administración', 'Pasantía']));

create or replace function private.is_pasantia()
 returns boolean
 language sql
 stable security definer
 set search_path to ''
as $function$
  select exists (select 1 from public.members where user_id = auth.uid() and active and role = 'Pasantía')
$function$;

-- (Con s:VENTAS_DIA de 20261228200000_ventas_por_marca_solo_fede: en la base se volvió a aplicar después.)
-- 2) Qué lee: el equipo (para entrar), la presencia, Comercial, los Pedidos de Comercial y lo del Banco de Imágenes.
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
    when private.is_pasantia() then p_key in ('s:PEOPLE', 's:APP_FLAGS', 's:PRESENCE', 's:COMERCIAL', 's:PEDIDOS_COM', 's:BANCO_DATOS', 's:BANCO_DRIVE', 's:BANCO_FOTOS', 's:BANCO_CONEX')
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
    when p_key in ('s:SUGGESTIONS', 's:SURVEYS', 's:PUB_VENTA', 's:VENTAS_PROD', 's:VENTAS_DIA') then private.is_admin_total() and private.my_person_id() = 'fede'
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
    when p_key in ('s:CAMPAIGNS', 's:META_ADS', 's:META_CREATIVES', 's:PAUTA_PLAN', 's:PAUTA_LIMITS') then exists (select 1 from public.members m where m.user_id = auth.uid() and m.active and m.role in ('Admin total', 'Admin'))
    when p_key in ('s:ADM_PROV_PRE', 's:ADM_MED_PRE') then exists (select 1 from public.members m where m.user_id = auth.uid() and m.active and ((m.role = 'Admin total' and m.person_id is distinct from 'alyssa') or (m.role = 'Admin' and m.person_id in ('patricia', 'emanuel')) or (m.role = 'Administración' and m.person_id = 'marlene')))
    when p_key = 's:ADM_LOC' then not private.is_tv()
    when p_key in ('s:ADM_JOBS', 's:ADM_EVENTS', 's:ADM_FOTOS', 's:ADM_FACT', 's:ADM_PROV', 's:ADM_MEDIOS') then exists (select 1 from public.members m where m.user_id = auth.uid() and m.active and ((m.role = 'Admin total' and m.person_id is distinct from 'alyssa') or m.role in ('Admin', 'Administración')))
    else p_key like 's:%'
  end
$function$;

-- 3) Qué guarda: solo lo del Banco de Imágenes y su presencia.
drop policy if exists "app_state: pasantía solo el banco (crear)" on public.app_state;
create policy "app_state: pasantía solo el banco (crear)" on public.app_state as restrictive for insert to public
  with check ((not private.is_pasantia()) or (key = any (array['s:BANCO_DATOS', 's:BANCO_FOTOS', 's:BANCO_CONEX', 's:PRESENCE'])));
drop policy if exists "app_state: pasantía solo el banco (modificar)" on public.app_state;
create policy "app_state: pasantía solo el banco (modificar)" on public.app_state as restrictive for update to public
  using ((not private.is_pasantia()) or (key = any (array['s:BANCO_DATOS', 's:BANCO_FOTOS', 's:BANCO_CONEX', 's:PRESENCE'])))
  with check ((not private.is_pasantia()) or (key = any (array['s:BANCO_DATOS', 's:BANCO_FOTOS', 's:BANCO_CONEX', 's:PRESENCE'])));

-- 4) Sin chat (como Revisor, Comercial y TV).
create or replace function private.no_chat()
 returns boolean
 language sql
 stable security definer
 set search_path to ''
as $function$
  select private.is_revisor() or private.is_comercial() or private.is_tv() or private.is_pasantia() or exists (
    select 1
    from public.app_state s
    cross join lateral jsonb_array_elements(case when jsonb_typeof(s.data) = 'array' then s.data else '[]'::jsonb end) e
    where s.key = 's:PEOPLE'
      and e->>'id' = private.my_person_id()
      and coalesce((e->>'noChat')::boolean, false)
  )
$function$;

-- 5) Archivos (bucket «material»): ve las fotos del Banco guardadas en la app (banco/…) y los archivos de los Pedidos de
-- Comercial (com/…); sube y borra solo en banco/… (la foto que no se pudo mandar a Drive).
drop policy if exists "material: pasantía solo banco y pedidos (ver)" on storage.objects;
create policy "material: pasantía solo banco y pedidos (ver)" on storage.objects as restrictive for select to public
  using ((bucket_id <> 'material') or (not private.is_pasantia()) or (name like 'banco/%') or (name like 'com/%'));
drop policy if exists "material: pasantía solo banco (subir)" on storage.objects;
create policy "material: pasantía solo banco (subir)" on storage.objects as restrictive for insert to public
  with check ((bucket_id <> 'material') or (not private.is_pasantia()) or (name like 'banco/%'));
drop policy if exists "material: pasantía solo banco (borrar)" on storage.objects;
create policy "material: pasantía solo banco (borrar)" on storage.objects as restrictive for delete to public
  using ((bucket_id <> 'material') or (not private.is_pasantia()) or (name like 'banco/%'));

-- 6) Sin avisos al celular.
drop policy if exists "push_subs: pasantía no" on public.push_subs;
create policy "push_subs: pasantía no" on public.push_subs as restrictive for insert to public
  with check (not private.is_pasantia());
