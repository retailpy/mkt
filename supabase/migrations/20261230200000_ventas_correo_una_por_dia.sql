-- Ventas por correo: una revisión por día y «Revisar ahora» desde la app. El script pregunta cada 5 minutos si le toca revisar.
alter table public.ventas_correo add column if not exists vivo_at timestamptz;   -- última vez que el script preguntó (sirve para saber si sigue conectado)
alter table public.ventas_correo add column if not exists pedido_at timestamptz; -- cuándo se tocó «Revisar ahora»
