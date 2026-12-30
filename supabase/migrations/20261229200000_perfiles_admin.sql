-- v531 · Perfiles «Admin digital» y «Admin administración» en Usuarios (pedido de Fede: «en usuarios tiene que salir un usuario
-- que se llama Admin digital que será Alyssa… si se desea que otra persona tenga ese usuario pueda ser también» y «Marlene sería
-- Admin administración, que tiene más datos completos que los de Administración nomás»).
--
-- Hasta ahora estaban fijos por persona: Alyssa ('alyssa') era Admin digital y Marlene ('marlene') veía los precios.
-- Ahora es un perfil de la cuenta (members.perfil), que se elige en Usuarios y permisos:
--   · «Admin digital»: rol Admin total + perfil 'Admin digital' (todo Diseño gráfico y CM, sin Administración de Marketing).
--   · «Admin administración»: rol Administración + perfil 'Admin administración' (la jefa del área: ve y cambia todo, con precios).
-- El rol sigue siendo el de siempre: todo lo que pide 'Admin total' o 'Administración' (avisos, permisos) no cambia.
-- Las reglas de la base quedan iguales para Alyssa y Marlene: solo cambia «la persona X» por «quien tenga ese perfil».

alter table public.members add column if not exists perfil text;
alter table public.members drop constraint if exists members_perfil_valido;
alter table public.members add constraint members_perfil_valido check (perfil is null or perfil in ('Admin digital', 'Admin administración'));

update public.members set perfil = 'Admin digital' where person_id = 'alyssa' and role = 'Admin total' and perfil is null;
update public.members set perfil = 'Admin administración' where person_id = 'marlene' and role = 'Administración' and perfil is null;

-- private.can_access_state: se parte de la función que está en la base (la van cambiando otras versiones) y se reemplazan
-- solo las dos condiciones por persona.
do $$
declare d text;
begin
  d := pg_get_functiondef('private.can_access_state(text, jsonb)'::regprocedure);
  d := replace(d, 'm.person_id is distinct from ''alyssa''', 'm.perfil is distinct from ''Admin digital''');
  d := replace(d, 'm.person_id = ''marlene''', 'm.perfil = ''Admin administración''');
  if d ~ '''(alyssa|marlene)''' then raise exception 'can_access_state todavía nombra a alyssa o marlene'; end if;
  execute d;
end $$;

-- Las dos reglas de los Locales (s:ADM_LOC) que dejaban afuera a 'alyssa'.
do $$
declare r record; q text; c text;
begin
  for r in select polname, pg_get_expr(polqual, polrelid) qual, pg_get_expr(polwithcheck, polrelid) chk
           from pg_policy where polrelid = 'public.app_state'::regclass
             and coalesce(pg_get_expr(polqual, polrelid), '') || coalesce(pg_get_expr(polwithcheck, polrelid), '') like '%''alyssa''%'
  loop
    q := replace(r.qual, '(m.person_id IS DISTINCT FROM ''alyssa''::text)', '(m.perfil IS DISTINCT FROM ''Admin digital''::text)');
    c := replace(r.chk, '(m.person_id IS DISTINCT FROM ''alyssa''::text)', '(m.perfil IS DISTINCT FROM ''Admin digital''::text)');
    if q is not null then execute format('alter policy %I on public.app_state using (%s)', r.polname, q); end if;
    if c is not null then execute format('alter policy %I on public.app_state with check (%s)', r.polname, c); end if;
  end loop;
  if exists (select 1 from pg_policy where polrelid = 'public.app_state'::regclass
             and coalesce(pg_get_expr(polqual, polrelid), '') || coalesce(pg_get_expr(polwithcheck, polrelid), '') like '%''alyssa''%')
  then raise exception 'quedó una regla con alyssa'; end if;
end $$;

-- En la ficha del equipo (s:PEOPLE), el mismo perfil, para que la app lo muestre a todos (Usuarios, Team MKT, el chat).
update public.app_state s
set data = (
    select jsonb_agg(case
        when e->>'id' = 'alyssa' and e->>'role' = 'Admin total' then e || '{"perfil":"Admin digital"}'::jsonb
        when e->>'id' = 'marlene' and e->>'role' = 'Administración' then e || '{"perfil":"Admin administración"}'::jsonb
        else e end order by i)
    from jsonb_array_elements(s.data) with ordinality t(e, i)),
  version = s.version + 1, updated_at = now()
where s.key = 's:PEOPLE' and jsonb_typeof(s.data) = 'array';
