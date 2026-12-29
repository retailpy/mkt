-- v524 · Spots y pantallas: el contenido (el video o la imagen) lo sube cualquiera del equipo que ve la sección
-- (Diseño gráfico, CM, Alyssa…). El video original va a Drive y en la app queda una copia liviana para verlo.
-- Las fechas, los canales y los locales los siguen cargando los de medios: eso lo controla la app.
--
-- Se quitan las dos reglas que dejaban guardar s:ADM_SPOTS solo a Admin total, Admin y Administración.
-- Quién lo lee y lo guarda sigue en private.can_access_state (todo el equipo menos TV, Revisor, Comercial y Pasantía).
drop policy if exists "app_state: spots y pantallas solo administración (crear)" on public.app_state;
drop policy if exists "app_state: spots y pantallas solo administración (modificar)" on public.app_state;
