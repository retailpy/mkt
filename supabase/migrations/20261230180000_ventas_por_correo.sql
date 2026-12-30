-- Ventas que llegan por correo (Publicado y alcance): un script de Google en el Gmail del equipo deja acá los archivos y la app de Fede los carga.
-- Lugar privado: solo Fede (Admin total) los ve y los borra. Nadie los sube desde la app: solo el script, con un permiso por archivo que da la función «ventas-correo».
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ventas', 'ventas', false, 26214400, array['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/pdf'])
on conflict (id) do nothing;

drop policy if exists "ventas: solo Fede (ver)" on storage.objects;
create policy "ventas: solo Fede (ver)" on storage.objects for select to authenticated
  using (bucket_id = 'ventas' and private.is_admin_total() and private.my_person_id() = 'fede');
drop policy if exists "ventas: solo Fede (borrar)" on storage.objects;
create policy "ventas: solo Fede (borrar)" on storage.objects for delete to authenticated
  using (bucket_id = 'ventas' and private.is_admin_total() and private.my_person_id() = 'fede');

-- La clave del script, de quién se leen los correos ([{de, tipo}]; se carga aparte, no va en el repositorio) y la última revisión.
create table if not exists public.ventas_correo (
  id integer primary key default 1 check (id = 1),
  secret text not null default encode(extensions.gen_random_bytes(24), 'hex'),
  remitentes jsonb not null default '[]'::jsonb,
  seen_at timestamptz,
  sent_at timestamptz,
  sent text[],
  error text
);
alter table public.ventas_correo enable row level security;
revoke all on public.ventas_correo from anon, authenticated;
insert into public.ventas_correo (id) values (1) on conflict (id) do nothing;
