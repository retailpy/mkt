-- v551 · Los avisos «para revisar» (copy, diseño o trabajo) le llegan siempre a Admin total y a Admin digital.
-- 1) El pedido a chat-push espera hasta 30 s (antes 5 s; algunos se cortaban).
do $do$
declare d text;
begin
  d := pg_get_functiondef('private.chat_push_notify()'::regprocedure);
  if position('timeout_milliseconds' in d) = 0 then
    d := replace(d, 'url := private.chat_push_url(),', 'timeout_milliseconds := 30000, url := private.chat_push_url(),');
    execute d;
  end if;
end $do$;

-- 2) Red de seguridad: cada 5 minutos se mira lo que está esperando la revisión de Admin total y se mandó entre hoy y ayer.
-- Si no quedó su aviso en s:NOTIFS (se cortó la conexión, se cerró la app, o lo guardó una app sin actualizar), se agrega,
-- y con eso sale la notificación al celular, la ventana y la alerta de siempre. No toca ningún otro dato.
create or replace function private.review_notifs_missing() returns jsonb
language sql stable security definer set search_path = '' as $$
  with loc as (select now() at time zone 'America/Asuncion' as t),
  src as (
    select s.key, e.v from public.app_state s, jsonb_array_elements(s.data) e(v)
    where s.key in ('s:posts', 's:CHANNEL_POSTS', 's:jobs') and jsonb_typeof(s.data) = 'array' and coalesce(e.v->>'ex', '') in ('', 'false')
  ),
  sent as (
    -- copy de la CM (publicaciones y Canal de WhatsApp)
    select 'copy' as k, src.key, v->>'id' as doc, l.e->>'by' as who, l.e->>'date' as d, l.e->>'time' as h,
           coalesce((select x.e->>'k' = 'fix' from jsonb_array_elements(v->'copyLog') with ordinality x(e, i) where x.i = l.i - 1), false) as fix
    from src cross join lateral (select x.e, x.i from jsonb_array_elements(case when jsonb_typeof(v->'copyLog') = 'array' then v->'copyLog' else '[]'::jsonb end) with ordinality x(e, i)
                                 where x.e->>'k' = 'send' order by x.i desc limit 1) l
    where src.key in ('s:posts', 's:CHANNEL_POSTS') and v->>'copySt' = 'rev' and coalesce(v->>'noCopy', '') in ('', 'false')
    union all
    -- diseño que arma la CM (dsg) y trabajos de Diseño gráfico o de CM (job)
    select case when src.key = 's:jobs' then 'job' else 'dsg' end, src.key, v->>'id', l.e->>'by', l.e->>'date', l.e->>'time', coalesce(l.e->>'fix', '') = 'true'
    from src cross join lateral (select x.e from jsonb_array_elements(case when jsonb_typeof(v->'changes') = 'array' then v->'changes' else '[]'::jsonb end) with ordinality x(e, i)
                                 where x.e->>'kind' = 'boceto' order by x.i desc limit 1) l
    where (src.key = 's:posts' and v->>'dsgSt' = 'rev')
       or (src.key = 's:jobs' and v->>'status' in ('Boceto finalizado', 'Corrección realizada', 'En revisión', 'Revisión')
           -- lo que mueve Admin total en un trabajo no necesita aviso
           and not exists (select 1 from public.app_state p, jsonb_array_elements(p.data) pp(v)
                           where p.key = 's:PEOPLE' and pp.v->>'name' = l.e->>'by' and pp.v->>'role' = 'Admin total'))
  ),
  mis as (
    select sent.* from sent, loc
    where coalesce(who, '') <> '' and d ~ '^\d{4}-\d{2}-\d{2}$' and h ~ '^\d{2}:\d{2}$'
      and d >= to_char(loc.t - interval '1 day', 'YYYY-MM-DD')
      and d || ' ' || h <= to_char(loc.t - interval '3 minutes', 'YYYY-MM-DD HH24:MI') -- tiempo para que se guarde el aviso normal
      and not exists (
        select 1 from public.app_state n, jsonb_array_elements(n.data) x(n)
        where n.key = 's:NOTIFS' and x.n->>'to' = 'admin' and x.n->>'type' = 'review'
          and coalesce(x.n->>'date', '') || ' ' || coalesce(x.n->>'time', '') >= to_char((sent.d || ' ' || sent.h)::timestamp - interval '2 minutes', 'YYYY-MM-DD HH24:MI')
          and case sent.k when 'job' then x.n->>'job' = sent.doc
                          when 'dsg' then x.n->>'post' = sent.doc and x.n->>'dsg' = 'true'
                          else x.n->>'post' = sent.doc and x.n->>'copy' = 'true' and (coalesce(x.n->>'canal', '') = 'true') = (sent.key = 's:CHANNEL_POSTS') end)
    order by d, h limit 20
  )
  select coalesce(jsonb_agg(
    jsonb_build_object('id', (extract(epoch from clock_timestamp()) * 1000)::bigint * 1000 + rn, 'to', 'admin', 'type', 'review', 'who', who, 'fix', fix, 'date', d, 'time', h, 'read', false, 'rep', true)
    || case k when 'job' then jsonb_build_object('job', doc) when 'dsg' then jsonb_build_object('post', doc, 'dsg', true)
              else jsonb_build_object('post', doc, 'copy', true, 'canal', key = 's:CHANNEL_POSTS') end order by d, h), '[]'::jsonb)
  from (select mis.*, row_number() over (order by d, h) as rn from mis) z
$$;

create or replace function private.review_notifs_repair() returns int
language plpgsql security definer set search_path = '' as $$
declare add jsonb;
begin
  if private.review_notifs_missing() = '[]'::jsonb then return 0; end if;
  perform 1 from public.app_state where key = 's:NOTIFS' for update; -- nadie guarda avisos en el medio
  add := private.review_notifs_missing();
  if add = '[]'::jsonb then return 0; end if;
  update public.app_state set data = data || add, version = version + 1, updated_at = now()
    where key = 's:NOTIFS' and jsonb_typeof(data) = 'array';
  return jsonb_array_length(add);
end $$;
revoke execute on function private.review_notifs_missing() from public, anon, authenticated;
revoke execute on function private.review_notifs_repair() from public, anon, authenticated;

select cron.schedule('rmh-avisos-a-revisar', '*/5 * * * *', 'select private.review_notifs_repair()');
