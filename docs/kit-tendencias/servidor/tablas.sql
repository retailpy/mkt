-- Kit Tendencias · tabla donde la función "kit-tendencias" guarda lo armado (tendencias y competencia).
-- Correr una vez en Supabase → SQL Editor (o como migración). No toca ninguna otra tabla.
create table if not exists public.kit_cache (
  clave      text primary key,            -- tendencias:dg · tendencias:cm · competencia:internacional · competencia:nacional
  data       jsonb not null,
  updated_at timestamptz not null default now()
);
-- Solo la función (con la clave de servicio) lee y escribe: la app pide todo a la función, nunca a la tabla directo.
alter table public.kit_cache enable row level security;
revoke all on public.kit_cache from anon, authenticated;

-- ---------------------------------------------------------------------------------------------------------
-- (Opcional) Competencia sola dos veces por día: 6:50 y 12:50 de Paraguay (9:50 y 15:50 UTC).
-- Antes: activar las extensiones pg_cron y pg_net (Database → Extensions) y guardar el secreto del cron en el Vault:
--   select vault.create_secret('EL_MISMO_TEXTO_QUE_CRON_SECRET', 'kit_cron_secret');
-- Cambiar TU-PROYECTO por el id del proyecto de Supabase.
-- ---------------------------------------------------------------------------------------------------------
-- select cron.schedule('kit-competencia', '50 9,15 * * *', $$
--   select net.http_post(
--     url := 'https://TU-PROYECTO.supabase.co/functions/v1/kit-tendencias',
--     headers := jsonb_build_object('Content-Type', 'application/json',
--       'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'kit_cron_secret')),
--     body := '{"accion":"competencia_actualizar","set":"ambos"}'::jsonb,
--     timeout_milliseconds := 120000);
-- $$);
