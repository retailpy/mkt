# Kit Tendencias + Competencia (sacado de Retail MKT Hub)

Este kit copia a otra app la sección **Tendencias de Diseño gráfico** de Retail MKT Hub (la misma búsqueda y las mismas
sugerencias gráficas) y la sección **Competencia**: las publicaciones que más funcionaron en Instagram a los supermercados
de **Paraguay** y a los de **afuera** (Pão de Açúcar siempre primero). Es el mismo código que usa la app hoy (v469),
separado para que funcione solo, sin nada propio de Retail MKT Hub.

> **Acá no hay contraseñas, tokens ni claves.** Los secretos van solo en Supabase (Edge Functions → Secrets).
> Nunca los pegues en un chat.

---

## 1. Qué muestra

### Tendencias (Diseño gráfico; también sirve para CM con `area:"cm"`)
1. **Campañas visuales**: las 8 notas más llamativas de prensa creativa y de diseño (campañas gráficas, piezas, packaging y
   rediseños de supermercados), con foto, país, cadena y “La idea” en una frase. Lo que viene en inglés o portugués, traducido.
2. **Afiches y ofertas · lo nuevo en Pinterest**: hasta 24 piezas de tableros de Pinterest (afiches de precios, encartes, key visuals).
3. **Visuales de campañas**: posteos y carruseles reales de Instagram de los supermercados de referencia del mundo
   (filtro por cadena; Pão de Açúcar primero).
4. **Google Imágenes**: búsquedas listas (afiches, folletos, packaging, cartelería…) y un buscador.
5. **Campañas de temporada**: las 8 próximas fechas comerciales (Paraguay y Latinoamérica) con cuándo empezar a diseñar,
   la idea gráfica y links a Pinterest, Behance y Google.
6. **Punto de venta y packaging**: 8 notas de exhibición, cartelería, góndolas, tiendas y marca propia.
7. **Cadenas de referencia** (44 cadenas con banderita, cada una abre ejemplos de sus campañas) y **Para inspirarte** (5 sitios).

Reglas de la búsqueda (están en `servidor/tendencias.ts`):
- Solo prensa creativa y de diseño: se descartan noticias de negocios (ventas, ganancias, acciones, nombramientos, estudios,
  congresos, tecnología, policiales, política).
- Puntaje por nota: supermercado, cadena conocida, alimentos, diseño, campaña, packaging, punto de venta, redes; resta premios,
  IA y notas generales de “marketing”. Más nuevas primero; en español suma; sin foto no va.
- Lo que habla de una fecha que no viene en los próximos 3 meses no se muestra (en diciembre no sale el Día de la Madre).
- No se repite lo que ya muestra la otra área (Diseño y CM ven cosas distintas). Pão de Açúcar va siempre primero.
- Se arma en el servidor y se guarda 3 horas; las traducciones y fotos ya buscadas se reutilizan.

### Competencia (nacional e internacional)
Pestañas **Paraguay | Internacional**, período (**7 días, 30 días o todo lo guardado**) y 4 vistas:
1. **Qué hizo cada cadena**: una tarjeta por cadena con la **foto 4:5 de lo que más le funcionó** (o lo último que subió),
   cuántas publicaciones hizo, de qué se trata y sus me gusta y comentarios. Arriba, un resumen con la publicación que más gustó.
2. **Todas las publicaciones**: galería de a 12, de la que más reacción tuvo a la que menos.
3. **Ranking**: todas las cadenas ordenadas por **tasa de interacción** (de cada 100 seguidores, cuántos reaccionaron por
   publicación), así las chicas no quedan tapadas por las grandes. Tocar una fila abre su tarjeta.
4. **Análisis e ideas**: la más activa, la que mejor conecta, el formato y los temas que más rinden, el mejor día, % con precios,
   e **Ideas para nosotros**.

Datos: Instagram (Business Discovery de Meta) dos veces por día. De otras cuentas Instagram solo da me gusta, comentarios
y seguidores (no el alcance). Las fotos de Instagram vencen a los pocos días: por eso se lee todos los días.

---

## 2. Archivos

| Archivo | Qué es |
|---|---|
| `servidor/tendencias.ts` | **El motor de búsqueda** (idéntico al de la app): fuentes, filtros, puntajes, traducción, fotos, Pinterest. |
| `servidor/competencia.ts` | Lectura de Instagram de la competencia (nacional e internacional). Solo usa `fetch`. |
| `servidor/index.ts` | La función del servidor (Supabase Edge Function `kit-tendencias`): sesión, guardado y acciones. |
| `servidor/tablas.sql` | La tabla `kit_cache` y (opcional) el horario automático de la competencia. |
| `pantalla/kit-ui.js` | Las dos pantallas en JavaScript puro: `KitTendencias.montarTendencias(...)` y `montarCompetencia(...)`. |
| `pantalla/estilos.css` | Los estilos (todo dentro de `.kit`, no toca el resto de la app). Oscuro y claro. |
| `pantalla/demo.html` + `datos-ejemplo.js` | Demo con datos inventados: se abre sin internet ni Meta para ver cómo queda. |
| `KIT-COMPLETO.md` | **Todo lo anterior en un solo archivo**, para adjuntarlo a Claude de una vez. |

De dónde sale cada cosa en Retail MKT Hub: `supabase/functions/integraciones/tendencias.ts` (igual),
`supabase/functions/integraciones/index.ts` (función `tendencias`), `api/referentes.js` (Competencia en Instagram),
`index.html` → `pTend` (Tendencias), `pCompNac`, `reComp`, `reAbout`, `cnAnalysis` (Competencia).

---

## 3. Cómo pasarlo a la otra app con Claude

1. Abrí Claude Code en la **otra app** (con su repositorio).
2. Adjuntá el archivo **`KIT-COMPLETO.md`** (o copiá la carpeta `kit-tendencias` dentro del repositorio de la otra app).
3. Pegale este mensaje (completá lo que está entre corchetes):

```
Te paso el kit "Tendencias + Competencia" de otra app nuestra (Retail MKT Hub). Quiero la misma sección en esta app:
Tendencias de Diseño gráfico (la misma búsqueda y sugerencias gráficas) y Competencia (lo que más les funcionó en
Instagram a los supermercados de Paraguay y de afuera). Leé primero el LEEME del kit y después:
1. Mirá cómo está armada esta app (framework, rutas/menú, login, base de datos) y decime en 5 líneas cómo lo vas a integrar.
2. Servidor: si la app usa Supabase, creá la Edge Function "kit-tendencias" con servidor/index.ts, tendencias.ts y
   competencia.ts, y la tabla de servidor/tablas.sql. Si no usa Supabase, pasá index.ts a su backend (es solo fetch) y
   guardá en su base lo que hoy va en kit_cache. No cambies la lógica de tendencias.ts ni de competencia.ts.
3. Pantallas: agregá "Tendencias" y "Competencia" al menú [en tal lugar / para tales roles]. Si la app es HTML/JS,
   usá pantalla/kit-ui.js y estilos.css tal cual; si es React/Vue/etc., envolvé montarTendencias/montarCompetencia en un
   componente (montar al abrir, destruir al salir) en vez de reescribirlas.
4. El botón "Actualizar" solo para [roles]. La función tiene que recibir la sesión de la persona.
5. Adaptá solo lo marcado "PARA ADAPTAR" si te lo pido: [marcas/país/cadenas, o "dejalo igual"].
6. Probá con pantalla/demo.html y con los datos reales; decime qué secretos tengo que cargar (solo los nombres,
   nunca me pidas los valores) y los pasos numerados para hacerlo.
```

---

## 4. Lo que tenés que hacer vos (una sola vez)

### En Supabase (proyecto de la otra app)
1. **SQL Editor** → pegá y corré `servidor/tablas.sql` (crea la tabla `kit_cache`).
2. **Edge Functions** → que Claude publique `kit-tendencias` **sin verificación de JWT** (`--no-verify-jwt`; la función revisa
   la sesión por su cuenta).
3. **Edge Functions → Secrets** → cargá (los valores escribilos ahí, **nunca en el chat**):
   - `META_TOKEN`: el token de Meta. Si la otra app es de Retail S.A., sirve **el mismo** que usa Retail MKT Hub (está en
     Vercel → proyecto de Retail MKT Hub → Settings → Environment Variables → `META_TOKEN`; copialo directo de ahí).
   - `CRON_SECRET`: un texto largo inventado (solo si querés que la competencia se actualice sola).
   - `IG_USER_ID` (opcional): el id del Instagram de empresa que hace las consultas; si no está, se busca solo.
   - `PINTEREST_TABLEROS` (opcional): tableros propios, separados por coma (`usuario/tablero,usuario/tablero`).
4. (Opcional) **Actualización automática dos veces por día**: Database → Extensions → activá `pg_cron` y `pg_net`, y corré
   la parte comentada de `tablas.sql` (cambiando `TU-PROYECTO` y guardando el mismo `CRON_SECRET` en el Vault).

### En Meta (solo si usás otro token)
1. El token tiene que ser de una persona con acceso a una **página de Facebook con un Instagram de empresa vinculado**.
2. Permisos: `instagram_basic`, `pages_show_list` y `pages_read_engagement` (con eso funciona Business Discovery).
3. Si Meta dice que el token venció, la pantalla lo avisa (“El token de Meta venció o es inválido: generá uno nuevo”).

Sin Meta, Tendencias funciona igual (las notas, Pinterest, temporada, Google y cadenas); “Visuales de campañas” muestra piezas
de los medios y Competencia queda vacía con el aviso.

---

## 5. Para adaptar (está marcado “PARA ADAPTAR” en el código)

| Qué | Dónde |
|---|---|
| Cadenas de afuera (Instagram) | `servidor/competencia.ts` → `INTERNACIONAL` |
| Competencia nacional (Instagram) | `servidor/competencia.ts` → `NACIONAL` (varios usuarios posibles por cadena) |
| Zona horaria, idioma de fechas, nombre de la pestaña del país, cuenta que va primero | `pantalla/kit-ui.js` → `CONFIG` |
| Fechas comerciales e ideas gráficas | `pantalla/kit-ui.js` → `SEASONS` y `EVENTOS_PY`; `servidor/tendencias.ts` → `FECHAS`, `FECHA`, `EVENTOS` |
| Lo que no se muestra por ser de Paraguay o nuestras marcas | `pantalla/kit-ui.js` → `PY_RE`; `servidor/tendencias.ts` → `PY` |
| Fuentes, búsquedas y puntajes | `servidor/tendencias.ts` → `M`, `P`, `GROUPS` |
| Tableros de Pinterest | secreto `PINTEREST_TABLEROS` o `servidor/tendencias.ts` → `PIN_BOARDS` |
| Cadenas de referencia y búsquedas de Google | `pantalla/kit-ui.js` → `REF_CHAINS`, `GQ`, `TREND_LINKS` |
| Colores | `pantalla/estilos.css` → variables de `.kit` (por ejemplo `.kit{--cyan:#e11d48}`) |

---

## 6. Datos (para quien programa)

Pedidos a la función (POST JSON, `Authorization: Bearer <sesión de Supabase>`):

| Pedido | Respuesta |
|---|---|
| `{ accion:"tendencias", area:"dg" \| "cm", force? }` | `{ ok, at, groups:[{ k:"super"\|"insp"\|"vis"\|"pins"\|"redes", items:[{ t, u, x, img, d, src, lang, chain, cc, tr? }] }] }` |
| `{ accion:"competencia" }` | `{ ok, internacional, nacional }`, cada uno `{ updated, accounts:{ clave:{ name, u, cc?, fol, err, posts:[{ img, link, ts, type, cap, likes, comments }] } } }` |
| `{ accion:"competencia_actualizar", set:"intl" \| "local" \| "ambos" }` | `{ ok, summary }` o `{ ok:false, error, hint }` (cron con `x-cron-secret`, o una persona: como mucho cada 15 min) |

- `force` de Tendencias: como mucho cada 10 minutos. Sin `force`, se renueva sola cada 3 horas.
- La tabla `kit_cache` guarda: `tendencias:dg`, `tendencias:cm`, `competencia:internacional`, `competencia:nacional`.
- Pantallas: `montarTendencias(el, { api, area:"dg", puedeActualizar, gcse? })` y `montarCompetencia(el, { api, puedeActualizar, tab? })`.
  `api(body)` devuelve la respuesta de la función; con supabase-js:
  `body => supabase.functions.invoke("kit-tendencias", { body }).then(r => r.data || { ok:false, error:r.error?.message })`.
- `gcse` (opcional): el ID de un buscador de Google (Programmable Search) para ver los resultados de Google Imágenes dentro de la app.

### Probado (3/12/2026)
- Pantallas (Playwright, 1440 px y 390 px): las 4 vistas de Competencia, pestañas, período, paginado, ranking que abre la
  tarjeta, tema claro, imágenes vencidas, sin desborde horizontal ni errores en consola.
- Servidor (Node, con feeds, Supabase e Instagram simulados): sesión, guardado de 3 horas, “Actualizar” limitado, filtros de
  negocios, traducción, fotos, Pinterest, competencia con usuarios alternativos y cuentas que fallan, token vencido.
