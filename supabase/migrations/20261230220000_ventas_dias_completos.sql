-- La venta completa de cada día (todos los productos y cadenas), comprimida, en la carpeta «dias» del lugar privado «ventas». La guarda y la lee solo Fede.
update storage.buckets set allowed_mime_types = array['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/pdf', 'application/gzip'] where id = 'ventas';
drop policy if exists "ventas: solo Fede (guardar días)" on storage.objects;
create policy "ventas: solo Fede (guardar días)" on storage.objects for insert to authenticated
  with check (bucket_id = 'ventas' and name like 'dias/%' and private.is_admin_total() and private.my_person_id() = 'fede');
drop policy if exists "ventas: solo Fede (cambiar días)" on storage.objects;
create policy "ventas: solo Fede (cambiar días)" on storage.objects for update to authenticated
  using (bucket_id = 'ventas' and name like 'dias/%' and private.is_admin_total() and private.my_person_id() = 'fede')
  with check (bucket_id = 'ventas' and name like 'dias/%' and private.is_admin_total() and private.my_person_id() = 'fede');
