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

---

# Archivos del kit

Cada archivo va completo, con su ruta dentro de la carpeta `kit-tendencias/`. Copiarlos tal cual.

## `servidor/tendencias.ts`

````ts
// Tendencias (Diseño y CM): qué hacen los supermercados y las marcas de consumo en campañas gráficas, packaging,
// punto de venta y redes sociales. Solo prensa creativa y de diseño: nada de noticias de negocios (ventas, acciones,
// aperturas, nombramientos, estudios de mercado). Fuentes: la búsqueda de cada medio (WordPress: ?s=…&feed=rss2, ordenada
// por fecha) y sus feeds. Lo que viene en portugués o inglés se traduce al español. Pão de Açúcar va siempre primero.
// Lo usa index.ts (acción "tendencias"); acá no se toca la base.

type Feed = { u: string; src: string; lang: string; cc: string; days: number; bing?: boolean; pin?: string };
export type Item = { t: string; u: string; x: string; img: string; d: string; src: string; lang: string; chain: string; cc: string; tr?: boolean };

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36 RetailMKTHub/1.0";
const plus = (s: string) => encodeURIComponent(s).replace(/%20/g, "+");
// Un medio con WordPress: sin texto es su feed (lo último, 45 días); con texto, su búsqueda (piezas de hasta 13 meses).
const wp = (base: string, src: string, lang: string, cc: string) => (q?: string): Feed => q
  ? { u: `${base}/?s=${plus(q)}&feed=rss2&orderby=date&order=DESC`, src, lang, cc, days: 400 }
  : { u: `${base}/feed/`, src, lang, cc, days: 45 };
const M = {
  roast: wp("https://roastbrief.com.mx", "Roastbrief", "es", "MX"),           // campañas y redes de marcas (México y Latinoamérica)
  creativos: wp("https://www.creativosonline.org", "Creativos Online", "es", "ES"),
  brandemia: wp("https://www.brandemia.org", "Brandemia", "es", "ES"),       // branding y packaging
  propmark: wp("https://propmark.com.br", "Propmark", "pt", "BR"),           // campañas de Brasil (Pão de Açúcar)
  promoview: wp("https://www.promoview.com.br", "Promoview", "pt", "BR"),     // activaciones y punto de venta (Brasil)
  cotw: wp("https://campaignsoftheworld.com", "Campaigns of the World", "en", "WW"),
  bpando: wp("https://bpando.org", "BP&O", "en", "WW"),                      // branding y packaging
  dieline: wp("https://thedieline.com", "The Dieline", "en", "US"),          // packaging
  rdb: wp("https://retaildesignblog.net", "Retail Design Blog", "en", "WW"), // diseño de tiendas
  dezeen: wp("https://www.dezeen.com", "Dezeen", "en", "GB"),
};
// Roastbrief: su búsqueda tarda demasiado; sus etiquetas (supermercados, tiktok, halloween…) responden al instante.
const slug = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const RT = (t: string): Feed => ({ u: `https://roastbrief.com.mx/tag/${slug(t)}/feed/`, src: "Roastbrief", lang: "es", cc: "MX", days: 400 });
// Tableros de Pinterest (afiches, encartes, posteos y carruseles de diseño): su feed oficial (RSS). Los elige Admin total.
// CM: posteos, carruseles y líneas gráficas de redes. Diseño: tableros con pines recientes de afiches de ofertas, precios, encartes, campañas de retail y supermercados
// (revisados: existen y tienen pines de 2024-2026). El más nuevo primero. Solo inspiración internacional: nada de Paraguay.
export const PIN_BOARDS: Record<string, string[]> = { dg: ["minthurakyaw2697/food-product-design", "toukirartistry/best-social-media-design-inspirations", "cgracan/design-retail-sale-promotional-design", "royalgraphics01/social-media-post-design", "multimediahstudio/promociones-supermercado", "chellypoplima/modelos-encarte", "haru_mx/black-friday-plantillas-canva"], cm: ["stephanygonzalezblanco95/inspiración-redes-sociales", "94maripf/social-media-post-design"] };
// Pines que hablan de Paraguay (lugares, cadenas, guaraníes): afuera, la galería es de gráficas internacionales.
const PY = /paragu|asunci[oó]n|ciudad del este|encarnaci[oó]n|san lorenzo|fernando de la mora|lambar[eé]|\.com\.py|\bpy\b|superseis|delimarket|biggie|salemma|casa rica|guaran[ií]|\bgs\.?\s?\d/i;
const PIN = (b: string): Feed => ({ u: `https://www.pinterest.com/${b.split("/").map(encodeURIComponent).join("/")}.rss`, src: "Pinterest", lang: "es", cc: "WW", days: 3650, pin: b });
const P: Record<string, Feed> = { // medios sin búsqueda por feed: solo lo último
  mm: { u: "https://www.meioemensagem.com.br/feed", src: "Meio & Mensagem", lang: "pt", cc: "BR", days: 45 },
  gkpb: { u: "https://gkpb.com.br/feed/", src: "GKPB", lang: "pt", cc: "BR", days: 45 },
  adnews: { u: "https://adnews.com.br/feed/", src: "AdNews", lang: "pt", cc: "BR", days: 45 },
  potw: { u: "https://packagingoftheworld.com/feed", src: "Packaging of the World", lang: "en", cc: "WW", days: 45 },
  graffica: { u: "https://graffica.info/feed/", src: "Gràffica", lang: "es", cc: "ES", days: 45 },
  smt: { u: "https://www.socialmediatoday.com/feeds/news/", src: "Social Media Today", lang: "en", cc: "US", days: 30 },
};
// Bing Noticias: solo para Ideas Random (lo que se está haciendo viral en redes).
const MKT: Record<string, string> = { es: "setlang=es&cc=MX", en: "setlang=en&cc=US" };
const B = (q: string, lang = "es"): Feed => ({ u: `https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss&qft=${encodeURIComponent('sortbydate="1"')}&${MKT[lang]}`, src: "Bing", lang, cc: lang === "es" ? "LA" : "US", days: 30, bing: true });

// Fechas comerciales que vienen (Paraguay/Latinoamérica): cómo las comunican los supermercados y las marcas.
const FECHAS: Record<number, string[]> = { 0:["vuelta a clases","verano"], 1:["vuelta a clases","San Valentín"], 2:["Pascua","Semana Santa"], 3:["Pascua","Día de la Madre"], 4:["Día de la Madre","Día del Padre"],
  5:["Día del Padre","San Juan"], 6:["vacaciones de invierno","Día de la Amistad"], 7:["Día del Niño","primavera"], 8:["primavera","Día del Niño"], 9:["Halloween","Octubre Rosa","Black Friday","Navidad"], 10:["Black Friday","Navidad"], 11:["Navidad","Año Nuevo"] };
// [búsqueda en español, en inglés, en portugués, cómo reconocerla en el texto]
const FECHA: Record<string, [string, string, string, RegExp]> = {
  "Navidad": ["navidad", "christmas", "natal", /navidad|navide[ñn]|christmas|xmas|\bnatal(ino|ina|inas|inos)?\b|pap[aá] noel|santa claus|holiday (ad|campaign|season)/i],
  "Octubre Rosa": ["octubre rosa", "breast cancer awareness", "outubro rosa", /octubre rosa|outubro rosa|pink october|breast cancer|c[aá]ncer de mama|c[aâ]ncer de mama|lazo rosa/i],
  "Black Friday": ["black friday", "black friday", "black friday", /black friday|cyber monday|cyber week/i],
  "Halloween": ["halloween", "halloween", "halloween", /halloween|d[ií]a de (los )?muertos|dia das bruxas/i],
  "Año Nuevo": ["año nuevo", "new year", "réveillon", /a[ñn]o nuevo|new year|ano novo|r[ée]veillon|fin de a[ñn]o/i],
  "Pascua": ["pascua", "easter", "páscoa", /pascua|easter|p[aá]scoa/i],
  "Semana Santa": ["semana santa", "easter", "semana santa", /semana santa|holy week|easter/i],
  "San Valentín": ["san valentín", "valentine", "dia dos namorados", /san valent[ií]n|valentine|enamorados|dia dos namorados/i],
  "Día de la Madre": ["día de la madre", "mother's day", "dia das mães", /d[ií]a de la madre|d[ií]a de las madres|mother'?s day|dia das m[aã]es/i],
  "Día del Padre": ["día del padre", "father's day", "dia dos pais", /d[ií]a del padre|father'?s day|dia dos pais/i],
  "vuelta a clases": ["regreso a clases", "back to school", "volta às aulas", /vuelta a clases|regreso a clases|back to school|volta [àa]s aulas|[uú]tiles escolares/i],
  "verano": ["verano", "summer", "verão", /verano|\bsummer\b|ver[aã]o/i],
  "San Juan": ["san juan", "festa junina", "festa junina", /san juan|festas? juninas?|s[aã]o jo[aã]o/i],
  "vacaciones de invierno": ["vacaciones de invierno", "winter", "férias de inverno", /vacaciones de invierno|f[ée]rias de inverno|winter (campaign|holidays)/i],
  "Día de la Amistad": ["día del amigo", "friendship day", "dia do amigo", /d[ií]a de la amistad|d[ií]a del amigo|friendship day|dia do amigo/i],
  "Día del Niño": ["día del niño", "children's day", "dia das crianças", /d[ií]a del ni[ñn]o|d[ií]a de la ni[ñn]ez|children'?s day|dia das crian[cç]as/i],
  "primavera": ["primavera", "spring", "primavera", /primavera|\bspring\b/i],
};
export const fechasQueVienen = () => { const m = new Date().getMonth(); return [...new Set([...FECHAS[m], ...FECHAS[(m + 1) % 12]])].slice(0, 4); };
// Fechas del calendario de Paraguay (mes, 0 = enero). Una nota o pieza de una fecha que no viene en los próximos 3 meses
// no se muestra (en octubre no sale el Día del Trabajador ni el Día de la Madre de mayo).
const EVENTOS: [RegExp, number[]][] = [
  [/d[ií]a del trabajador|d[ií]a do trabalhador|1 de mayo|1º de maio|labou?r day|may day/i, [4]], [/d[ií]a de la madre|d[ií]a de las madres|dia das m[aã]es|mother'?s day/i, [4]],
  [/independencia|independ[eê]ncia/i, [4]], [/d[ií]a del padre|dia dos pais|father'?s day/i, [5]], [/san juan|festas? juninas?|s[aã]o jo[aã]o/i, [5]],
  [/d[ií]a del amigo|d[ií]a de la amistad|dia do amigo|friendship day/i, [6]], [/d[ií]a del ni[ñn]o|dia das crian[cç]as|children'?s day/i, [7]],
  [/primavera|d[ií]a de la juventud|d[ií]a del estudiante/i, [8]], [/halloween|dia das bruxas|d[ií]a de (los )?muertos/i, [9]], [/octubre rosa|outubro rosa|pink october|c[aá]ncer de mama/i, [9]],
  [/black friday|cyber monday|cyber week/i, [10]], [/navidad|navide[ñn]|christmas|xmas|\bnatal(ino|ina)?\b|pap[aá] noel|santa claus/i, [11]], [/a[ñn]o nuevo|ano novo|new year|r[ée]veillon/i, [11, 0]],
  [/san valent[ií]n|valentine|enamorados|dia dos namorados/i, [1]], [/carnaval|carnival/i, [1]], [/vuelta a clases|regreso a clases|back to school|volta [àa]s aulas/i, [1]],
  [/pascua|easter|p[aá]scoa|semana santa/i, [2, 3]], [/copa am[eé]rica|mundial|world cup|copa do mundo/i, [5, 6]],
];
const mesesQueVienen = () => { const m = new Date().getMonth(); return [m, (m + 1) % 12, (m + 2) % 12]; };
export const fueraDeTemporada = (txt: string) => { const ok = mesesQueVienen(); return EVENTOS.some(([re, ms]) => re.test(txt) && !ms.some((x) => ok.includes(x))); };

// Cadenas de referencia → país (para la banderita) y nombre.
const CHAINS: [RegExp, string, string][] = [
  [/p[aã]o de a[cç][uú]car/i, "BR", "Pão de Açúcar"], [/\bst\.? ?marche\b/i, "BR", "St. Marche"], [/zona sul/i, "BR", "Zona Sul"], [/\bassa[ií] atacadista|\batacad[aã]o\b/i, "BR", "Assaí / Atacadão"],
  [/\boxxo\b/i, "MX", "OXXO"], [/city market/i, "MX", "City Market"], [/\bla comer\b/i, "MX", "La Comer"], [/chedraui/i, "MX", "Chedraui"], [/soriana/i, "MX", "Soriana"], [/bodega aurrera/i, "MX", "Bodega Aurrera"],
  [/ametller/i, "ES", "Ametller Origen"], [/corte ingl[eé]s/i, "ES", "El Corte Inglés"], [/hipercor/i, "ES", "Hipercor"], [/mercadona/i, "ES", "Mercadona"], [/bonpreu|esclat/i, "ES", "Bonpreu"], [/\beroski\b/i, "ES", "Eroski"], [/alcampo/i, "ES", "Alcampo"],
  [/whole foods/i, "US", "Whole Foods"], [/trader joe/i, "US", "Trader Joe's"], [/wegmans/i, "US", "Wegmans"], [/sprouts farmers/i, "US", "Sprouts"], [/\bwalmart\b/i, "US", "Walmart"], [/costco/i, "US", "Costco"], [/kroger/i, "US", "Kroger"], [/fairway/i, "US", "Fairway"],
  [/waitrose/i, "GB", "Waitrose"], [/\bm&s\b|marks (&|and) spencer/i, "GB", "M&S Food"], [/\btesco\b/i, "GB", "Tesco"], [/sainsbury/i, "GB", "Sainsbury's"], [/\basda\b/i, "GB", "Asda"], [/co-?op food/i, "GB", "Co-op"],
  [/monoprix/i, "FR", "Monoprix"], [/carrefour/i, "FR", "Carrefour"], [/intermarch[eé]/i, "FR", "Intermarché"], [/albert heijn/i, "NL", "Albert Heijn"], [/\blidl\b/i, "DE", "Lidl"], [/\baldi\b/i, "DE", "Aldi"], [/\bedeka\b/i, "DE", "Edeka"], [/\brewe\b/i, "DE", "REWE"],
  [/\bJumbo\b/, "CL", "Jumbo"], [/tottus/i, "CL", "Tottus"], [/unimarc/i, "CL", "Unimarc"], [/\bcoto\b/i, "AR", "Coto"], [/carulla/i, "CO", "Carulla"], [/\bmakro\b/i, "LA", "Makro"],
  [/freshippo|\bhema\b/i, "CN", "Freshippo / Hema"], [/\baeon\b/i, "JP", "AEON"], [/\be-?mart\b/i, "KR", "Emart"], [/woolworths/i, "AU", "Woolworths"], [/\bcoles\b/i, "AU", "Coles"],
];
const chainOf = (t: string) => { for (const [re, cc, n] of CHAINS) if (re.test(t)) return { cc, n }; return null; };

// ---------- Qué es cada nota (en español, portugués e inglés) ----------
const SUPER = /supermerc|supermarket|hipermerc|hypermarket|grocer|mercearia|atacarejo|minimercado|autoservicio|convenience store|tienda de conveniencia|loja de conveni|marca propia|marca pr[oó]pria|marca blanca|private label|own[- ]brand|store brand/i;
const FOOD = /aliment|comida|\bfood|snack|bebida|beverage|\bdrinks?\b|cerveza|cerveja|\bbeer|\bvino\b|vinho|\bwine|caf[eé]\b|coffee|helado|sorvete|ice cream|chocolate|galleta|biscoito|bolacha|cookie|\bpan\b|\bp[aã]es?\b|bread|panader|padaria|bakery|leche|leite|\bmilk|queso|queijo|cheese|\bcarnes?\b|\bmeat|frut|fruit|verdura|vegetal|hortali|pizza|hamburgues|burger|ketchup|mayonesa|maionese|salsa|molho|\bsauce|cereal|yogur|iogurte|yogurt|refresco|refrigerante|\bsoda|jugo|\bsuco|juice|dulce|\bdoce|candy|golosina|caramelo|pasta|\barroz|\brice\b|aceite|azeite|\boil\b|condimento|tempero|\bspices?\b|receta|receita|recipe|cocina|cozinha|kitchen|\bchef|restaurante|restaurant|mcdonald|burger king|\bkfc\b|coca-cola|pepsi|heinz|nestl[eé]|doritos|lay'?s|oreo|kit ?kat|fanta|sprite|red bull|danone|unilever|kraft|mondelez|ambev|heineken|corona\b|starbucks|domino'?s|subway|taco bell|pizza hut|ifood|rappi|uber eats|delivery|bimbo|gamesa|sabritas|guaran[aá]|skol|brahma|doriana|bauducco|piracanjuba|britannia|uncrustables/i;
const DESIGN = /dise[ñn]o|design|empaque|embalaje|envoltorio|branding|rebrand|identidad (visual|de marca|corporativa)|identidade (visual|de marca)|visual identity|brand identity|nueva imagen|nova identidade|nueva identidad|\blogo|tipograf|typograph|ilustraci|ilustra[cç]|illustrat|afiche|\bcartel\b|cartaz|p[oó]sters?\b|flyer|folleto|folheto|encarte|key visual|gr[aá]fica|graphic|packag|embalag|envase|art direction|direcci[oó]n de arte|dire[cç][aã]o de arte|mascota|mascote|mascot|personaje|edici[oó]n limitada|edi[cç][aã]o limitada|limited[- ]edition/i;
const PACK = /packag|embalag|embalaje|empaque|envoltorio|envase|etiqueta|r[oó]tulo|\blabels?\b|\blatas?\b|\bcans?\b|botella|garrafa|bottle|frasco|\bjar\b|caja de|caixa de|\bbox\b|edici[oó]n limitada|edi[cç][aã]o limitada|limited[- ]edition|marca propia|marca pr[oó]pria|private label|own[- ]brand/i;
const CAMPAIGN = /campa[ñn]|campanha|campaign|anuncio|an[uú]ncio|advert|\bads?\b|commercial\b|nuevo comercial|novo comercial|comercial de (tv|televisi|natal|navidad)|\bspot\b|publicidad|publicidade|propaganda|activaci[oó]n|ativa[cç][aã]o|activation|\bstunt|\booh\b|outdoor|v[ií]a p[uú]blica|m[ií]dia exterior|billboard|valla|colaboraci[oó]n|colabora[cç][aã]o|\bcollab|parceria|alianza|edici[oó]n limitada|edi[cç][aã]o limitada|limited[- ]edition|\bfilme\b|cortometraje/i;
const LAUNCH = /\blanza|\blan[cç]a|launch|estrena|estreia|presenta\b|apresenta|nuevo sabor|novo sabor|new flavou?r|novedad|novidade/i;
const SOCIAL = /tiktok|instagram|facebook|whatsapp|threads|youtube|redes sociales|redes sociais|social media|\breels?\b|carrusel|carrossel|carousel|\bstories\b|\bmemes?\b|viral|influencer|influenciador|creador(es|as)? de contenido|criador(es|as)? de conte[uú]do|content creators?|\bcreators?\b|\bugc\b|\btrends?\b|tendencia en redes|challenge|\breto\b|desaf[ií]o|hashtag|serie vertical|\bstreamer|community manager|en redes|nas redes|engagement|seguidores|followers|comentarios|coment[aá]rios/i;
const POS = /punto de venta|ponto de venda|point[- ]of[- ]sale|\bpop\b|in-?store|exhibici|exhibidor|\bdisplays?\b|g[oó]ndola|\bshelf|shelves|prateleira|lineal|vitrine|vidriera|escaparate|window display|carteler[ií]a|se[ñn]al[ée]tica|sinaliza[cç][aã]o|signage|wayfinding|store design|(dise[ñn]o|interiorismo) de (la )?tienda|projeto de loja|interiorismo|interior design|retail design|tienda concepto|loja conceito|concept store|flagship|\blayout|checkout|carrito|carrinho|trolley|shopping cart|\btote\b|sacola|bolsa (reutilizable|de compras)|estande|merchandising|pop-?up|nueva tienda|nova loja|new store|store (redesign|interior|concept)|supermarket (interior|design)|grocery store design/i;
// Afuera (en el título): negocios, nombramientos, cuentas de agencias, estudios, eventos, tecnología, el morro Pão de Açúcar y policiales.
const NEG_T = new RegExp([
  "\\bventas (suben|caen|crecen|bajan|aumentan|r[eé]cord)", "sus ventas", "r[eé]cord (de|en) ventas", "\\bvendas (sobem|caem|crescem|recorde)", "recorde de vendas", "\\bsales (rise|fall|grow|growth|drop|up|down|jump|surge|decline)", "like-for-like", "(record|annual|quarterly) sales",
  "factur", "faturamento", "ganancia", "\\blucro", "ingresos", "receita (l[ií]quida|bruta|operacional)", "revenue", "earnings", "\\bprofits?\\b", "resultados? (financ|trimes|del (primer|segundo|tercer|cuarto) trimestre|anuales|de ventas|l[ií]quido)", "trimestre", "\\bq[1-4]\\b", "quarterly", "(first|second|third|fourth) quarter", "balan[cç]o",
  "acciones (suben|bajan|caen|se disparan)", "a[cç][oõ]es (sobem|caem|disparam|recuam|do gpa|da companhia|da empresa)", "bolsa de valores", "ibovespa", "pcar3", "\\bb3\\b", "cotiza", "(stock|share) price", "inversi[oó]n", "inversores", "inversionista", "investimento", "investidor", "\\binvest",
  "recupera[cç][aã]o judicial", "d[ií]vida", "deuda", "\\bdebt", "\\bipo\\b", "fusi[oó]n", "fus[aã]o", "merger", "adquisici", "aquisi[cç]", "acquisi", "compra (de|da|do) (rede|empresa|participa)", "market share", "cuota de mercado", "participa[cç][aã]o de mercado",
  "crecimiento", "crescimento", "\\bgrowth\\b", "motor de", "\\bsector\\b", "\\bsetor\\b", "negocios?\\b", "neg[oó]cios?\\b", "\\bbusiness", "empresas\\b", "industria", "ind[uú]stria", "el mercado", "o mercado", "the market\\b", "mercado (de|do) (consumo|trabajo|trabalho|varejo|retail|alimentos)",
  "comportamiento del consumidor", "comportamento do consumidor", "consumer (behaviou?r|trends|insights|spending)", "h[aá]bitos de (consumo|compra)", "consumidores (gastan|prefieren|buscan)",
  "\\bceo\\b", "\\bcfo\\b", "\\bcmo\\b", "diretora?\\b", "director (general|ejecutivo|de marketing|creativo)", "presidente", "\\bvp\\b", "vicepresidente", "executiv", "nombra", "nomea", "\\bcontrata", "ficha a", "appoint", "\\bhires\\b", "\\bnamed\\b",
  "se (une|suma) a (la agencia|el equipo)", "assume (a|o|como) (dire|presid|vice|cargo|lideran)", "promovid[oa] a", "deixa (a|o) (cargo|empresa|ag[eê]ncia)",
  "layoff", "despid", "demiss", "sindicat", "huelga", "greve", "\\bstrike", "demanda", "juicio", "processo (judicial|contra)", "processa ", "lawsuit", "\\bsues?\\b", "multa", "recall", "retira del mercado", "arancel", "tarifa", "tariff", "inflaci", "infla[cç][aã]o", "precios? (sube|baja)", "pre[cç]os? (sobe|cai)",
  "expansi[oó]n", "expans[aã]o", "(gana|conquista|suma|consigue) (la |a )?(nueva )?cuenta", "nova conta", "conquista (a )?conta", "wins (the )?account", "account win", "\\bpitch", "licitaci", "agencia del a[ñn]o", "ag[eê]ncia do ano", "holding",
  "retail media", "m[ií]dia de varejo", "medios de retail", "program[aá]tic", "adtech", "martech", "\\bcrm\\b", "\\berp\\b", "saas", "software", "first[- ]party", "anunciantes",
  "pesquisa", "survey", "encuesta", "estudio (revela|de mercado|muestra|indica|se[ñn]ala|sobre)", "seg[uú]n (un|el) estudio", "estudo (revela|mostra|aponta|indica)", "segundo (o |um )?estudo", "\\bstudy (finds|shows|reveals)", "new study", "informe", "relat[oó]rio", "\\breport", "ranking", "[ií]ndice", "webinar", "podcast", "entrevista", "interview", "opini[oó]n", "columna", "coluna",
  "says commenter", "comments? update", "readers? (say|react)", "campanhas da semana", "congreso", "congresso", "conference", "summit", "feria", "trade show", "apas show", "\\bnrf\\b", "\\bexpo\\b", "\\bforo\\b", "f[oó]rum", "jornada", "masterclass", "\\bcurso", "workshop",
  "chatgpt", "openai", "gemini", "copilot", "wordpress", "plugin", "\\bapps? para", "inteligencias artificiales", "agentic", "ag[ée]ntico", "metaverso", "blockchain", "cripto", "\\bnft", "transformaci[oó]n digital",
  "bondinho", "morro d", "\\burca\\b", "telef[ée]rico", "cable car", "sugarloaf", "corrida", "caminhada", "maratona", "marathon", "carrera", "caminata", "corre y camina", "cart[aã]o-postal", "cart[õo]es-postais", "ponto tur[ií]stico",
  "asalt", "\\brobo\\b", "assalto", "roubo", "crimen", "\\bcrime", "polic[ií]a", "\\bmuri[oó]", "asesin", "fallec", "falece", "\\bdie[ds]\\b", "killed", "tiroteo", "incendio", "inc[eê]ndio", "accidente", "acidente",
  "gobierno", "governo", "government", "elecci", "elei[cç]", "election", "ministerio", "minist[eé]rio", "impuesto", "imposto", "\\btax\\b", "\\bley\\b", "\\blei\\b", "regulaci", "regula[cç]",
].join("|"), "i");
// Aperturas de tiendas: afuera, salvo que la nota sea del diseño de la tienda (concepto, pop-up, interiorismo).
const OPEN = /inaugura|\babr(e|en|ir[aá]n?|i[oó]) (su |sus |una |uma |a |o |nova |nueva |novas |nuevas |primera |primeira |\d+ )*(tiendas?|lojas?|sucursal(es)?|locales|unidades|stores?)\b|nuevas? (tiendas|sucursal(es)?|locales)|novas? lojas|new stores?|store openings?|apertura de|abertura de|cierre de|fechamento|\bcloses?\b|closing/i;
const OPEN_OK = /pop-?up|concept|conceito|concepto|tempor(al|[aá]ri)|ef[ií]mer|dise[ñn]o|design|interior|experiencia|experi[eê]ncia|flagship/i;
const negTitle = (t: string) => NEG_T.test(t) || (OPEN.test(t) && !OPEN_OK.test(t));
// Afuera aunque esté en el resumen: finanzas fuertes y el morro.
const NEG_X = /pcar3|ibovespa|faturamento|lucro l[ií]quido|receita l[ií]quida|earnings|quarterly|recupera[cç][aã]o judicial|bondinho|morro do p[aã]o|corrida e caminhada|carrera y caminata|corre y camina/i;
// Restan puntos: premios, IA, notas generales sobre “el marketing”.
const SOFT = /premio|pr[eê]mio|award|\blions\b|effie|ganadores|vencedores|winners|shortlist|jurado|\bj[uú]ri\b|\bia\b|\bai\b|inteligencia artificial|intelig[eê]ncia artificial|el marketing|o marketing|marketers?|estrategia|estrat[eé]gia|strategy|tendencias para|insights?/i;

type F = { sup: number; chain: number; pda: number; food: number; des: number; pack: number; camp: number; launch: number; soc: number; pos: number; soft: number; fecha: number };
const feat = (t: string, x: string, fechaRe?: RegExp): F => {
  const all = t + " " + x, ch = chainOf(all);
  return { sup: SUPER.test(all) || ch ? 1 : 0, chain: ch ? 1 : 0, pda: ch?.n === "Pão de Açúcar" ? 1 : 0, food: FOOD.test(all) ? 1 : 0, des: DESIGN.test(all) ? 1 : 0, pack: PACK.test(all) ? 1 : 0,
    camp: CAMPAIGN.test(all) ? 1 : 0, launch: LAUNCH.test(t) ? 1 : 0, soc: SOCIAL.test(all) ? 1 : 0, pos: POS.test(all) ? 1 : 0, soft: SOFT.test(t) ? 1 : 0, fecha: fechaRe && fechaRe.test(all) ? 1 : 0 };
};

type G = { k: string; n: number; cap: number; pda?: boolean; feeds: () => Feed[]; need: (f: F) => boolean; score: (f: F) => number; fecha?: boolean };
const fechaFeeds = () => fechasQueVienen().flatMap((f) => { const [es, en, pt] = FECHA[f] || [f, f, f]; return [RT(es), M.creativos(es), M.cotw(en), M.propmark(pt)]; });
const GROUPS: Record<string, G[]> = {
  dg: [
    // Campañas visuales: campañas gráficas, piezas, packaging y rediseños de supermercados (y de las marcas que venden).
    { k: "super", n: 8, cap: 3, pda: true,
      feeds: () => [M.cotw("supermarket"), M.cotw("grocery"), RT("supermercados"), RT("supermercado"), RT("walmart"), RT("oxxo"), M.creativos("supermercado"), M.brandemia("supermercado"), M.propmark("supermercado"), M.propmark("pão de açúcar"), M.bpando("supermarket"), M.dieline("supermarket"),
        M.roast(), M.cotw(), M.creativos(), M.brandemia(), M.propmark(), P.gkpb, P.mm, P.adnews],
      need: (f) => (f.sup || f.food) && (f.des || f.camp) ? true : false,
      score: (f) => 4 * f.sup + 2 * f.chain + f.food + 2 * f.des + 2 * f.camp + f.pack + 0.5 * f.launch - 2 * f.soft },
    // Punto de venta y packaging: exhibición, cartelería, tiendas, envases y marca propia.
    { k: "insp", n: 8, cap: 3,
      feeds: () => [M.dieline("grocery"), M.dieline("private label"), M.bpando("grocery"), M.bpando("supermarket"), M.rdb("supermarket"), M.rdb("grocery"), M.dezeen("supermarket"), M.promoview("supermercado"), M.brandemia("packaging"),
        M.dieline(), M.bpando(), P.potw, P.graffica, M.rdb()],
      need: (f) => (f.pack || f.pos) && (f.sup || f.food) ? true : false,
      score: (f) => 3 * f.sup + 3 * f.pack + 2 * f.pos + f.des + f.food + f.chain - 2 * f.soft },
    // Visuales (si todavía no hay posteos de Instagram): piezas de campañas y packaging, como galería.
    { k: "vis", n: 12, cap: 4, pda: true,
      feeds: () => [M.cotw("supermarket"), M.cotw("grocery"), M.cotw("food"), M.propmark("pão de açúcar"), M.dieline("grocery"), M.bpando("grocery"), M.bpando("supermarket"), P.potw, M.dieline()], // sin fotos de personas ni de eventos
      need: (f) => (f.sup || f.food) && (f.des || f.camp || f.pack) ? true : false,
      score: (f) => 3 * f.sup + f.chain + f.food + 2 * f.des + f.camp + f.pack - 2 * f.soft },
  ],
  cm: [
    // Contenidos que funcionan: lo que hacen en redes los supermercados y las marcas de consumo.
    { k: "super", n: 8, cap: 3, pda: true,
      feeds: () => [RT("supermercados"), RT("supermercado"), RT("walmart"), RT("oxxo"), RT("tiktok"), RT("redes-sociales"), RT("instagram"), M.cotw("social media"), M.cotw("grocery"), M.creativos("supermercado"), M.propmark("pão de açúcar"), M.propmark("supermercado"),
        M.roast(), M.cotw(), P.gkpb, P.mm, P.adnews],
      need: (f) => (f.sup || f.food) && (f.soc || f.camp) ? true : false,
      score: (f) => 4 * f.sup + 2 * f.chain + 3 * f.soc + f.camp + f.food + 0.5 * f.launch - 2 * f.soft },
    // Campañas y contenidos por fecha: cómo comunican las fechas que vienen (las del año pasado también sirven de referencia).
    { k: "redes", n: 8, cap: 3, fecha: true, feeds: fechaFeeds,
      need: (f) => f.fecha && (f.camp || f.soc || f.des || f.launch) ? true : false, // campañas de la fecha de cualquier marca de consumo (primero supermercados y alimentos)
      score: (f) => 3 * f.sup + f.chain + 2 * f.soc + f.camp + f.des + 2 * f.food - 2 * f.soft },
    { k: "vis", n: 12, cap: 4, pda: true,
      feeds: () => [M.cotw("supermarket"), M.cotw("social media"), M.propmark("pão de açúcar"), M.cotw("grocery"), M.cotw("food"), M.dieline("grocery")],
      need: (f) => (f.sup || f.food) && (f.camp || f.soc || f.des) ? true : false,
      score: (f) => 3 * f.sup + f.chain + 2 * f.soc + f.camp + f.des + f.food - 2 * f.soft },
  ],
  // Ideas Random (CM): lo que está pegando en TikTok, Instagram y Facebook.
  ideas: [
    { k: "ideas", n: 12, cap: 4,
      feeds: () => [B("tendencia TikTok"), B("viral TikTok comida"), B("trend Instagram reels"), B("challenge viral redes"), B("receta viral TikTok"), B("TikTok food trend", "en"), B("viral Instagram reel trend", "en"), RT("tiktok"), RT("viral"), P.smt],
      need: (f) => !!f.soc, score: (f) => 2 * f.soc + 2 * f.food + f.sup - f.soft },
  ],
};

// ---------- Lectura de los feeds ----------
const decode = (t: string) => t.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&#8230;|&hellip;/g, "…").replace(/&#8217;|&rsquo;/g, "’").replace(/&#8216;|&lsquo;/g, "‘").replace(/&#822[01];|&[lr]dquo;/g, "\"")
  .replace(/&#8211;|&ndash;/g, "–").replace(/&#8212;|&mdash;/g, "—").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&amp;/g, "&").replace(/&quot;/g, "\"").replace(/&#039;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ");
const strip = (h: string) => decode(decode(h)).replace(/<[^>]+>/g, " ").replace(/La entrada .*? se publicó primero en .*$/s, "").replace(/The post .*? appeared first on .*$/s, "").replace(/O post .*? apareceu primeiro em .*$/s, "")
  .replace(/\[(…|\.\.\.)\]/g, "…").replace(/\s+/g, " ").trim();
const tag = (x: string, n: string) => { const m = x.match(new RegExp(`<${n}[^>]*>([\\s\\S]*?)</${n}>`)); return m ? m[1] : ""; };
const BAD_IMG = /s\.w\.org|gravatar|emoji|feedburner|pixel|spacer|blank\.|\/avatars?\/|\/icons?\/|1x1|\.svg(\?|$)|\.gif(\?|$)|placeholder|share-?button|facebook\.com\/tr|doubleclick|\/\/ads\./i;
const bigger = (u: string) => u.replace(/-(\d{2,3})x(\d{2,3})(?=\.(jpe?g|png|webp)(\?|$))/i, (m, w, h) => (+w <= 300 && +h <= 300 ? "" : m)); // miniatura de WordPress → la imagen entera
function pickImg(it: string, html: string){
  const cands = [
    ...[...it.matchAll(/<media:(?:content|thumbnail)[^>]+url=["']([^"']+)["']/g)].map((m) => m[1]),
    ...[...it.matchAll(/<enclosure[^>]+url=["']([^"']+)["'][^>]*type=["']image/g)].map((m) => m[1]),
    ...[...it.matchAll(/<enclosure[^>]+type=["']image[^"']*["'][^>]*url=["']([^"']+)["']/g)].map((m) => m[1]),
    ...[...html.matchAll(/<img[^>]+src=["']([^"']+)["']/g)].map((m) => m[1]),
  ].map((u) => decode(u).trim().replace(/^http:\/\//, "https://")).filter((u) => /^https:\/\//.test(u) && !BAD_IMG.test(u));
  return cands.length ? bigger(cands[0]) : "";
}
export type Stat = { u: string; st: number | string; n: number; img: number };
const feedMemo = new Map<string, { at: number; items: any[]; st: number | string }>();
async function readFeed(f: Feed, stats?: Stat[]){
  const m = feedMemo.get(f.u);
  if (m && Date.now() - m.at < 20 * 60e3){ stats?.push({ u: f.u, st: m.st, n: m.items.length, img: m.items.filter((i) => i.img).length }); return m.items; }
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 16000); // las búsquedas de algunos medios tardan
  let st: number | string = 0, items: any[] = [];
  try {
    const r = await fetch(f.u, { headers: { "User-Agent": UA, "Accept": "application/rss+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5" }, signal: ctl.signal });
    st = r.status;
    if (r.ok){
      const xml = (await r.text()).slice(0, 1_500_000);
      items = [...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/g)].slice(0, 30).map(([it]) => {
        const desc = tag(it, "description"), body = tag(it, "content:encoded");
        let t = strip(tag(it, "title")); const u = decode(tag(it, "link")).trim();
        let x = strip(desc).slice(0, 260), src: string = f.src, link = u, img = "";
        if (f.bing){ // Bing Noticias: el link real va en el parámetro url, el medio en News:Source y la foto en News:Image
          try { link = new URL(u).searchParams.get("url") || u; } catch { /* queda el de Bing */ }
          src = strip(tag(it, "News:Source")) || "Bing Noticias";
          const bi = decode(tag(it, "News:Image")).trim(); if (bi) img = bi.replace(/^http:/, "https:") + "&w=640&h=360&c=14";
        } else img = pickImg(it, decode(desc + body));
        if (f.pin){ img = img.replace(/\/(236x|170x|474x)\//, "/564x/"); if (!t.trim()) t = "Pieza en Pinterest"; src = "Pinterest"; } // la imagen más grande del pin
        if (!x && body) x = strip(body).slice(0, 260);
        const pd = Date.parse(decode(tag(it, "pubDate") || tag(it, "dc:date")).trim());
        return { t, u: link, x, img, d: isNaN(pd) ? "" : new Date(pd).toISOString(), src, lang: f.lang, cc: f.cc, days: f.days, pin: f.pin || "" };
      }).filter((i) => i.t && i.d && /^https?:\/\//.test(i.u));
    }
  } catch (e: any){ st = e?.name === "AbortError" ? "timeout" : "error"; }
  finally { clearTimeout(tm); }
  feedMemo.set(f.u, { at: Date.now(), items, st });
  stats?.push({ u: f.u, st, n: items.length, img: items.filter((i) => i.img).length });
  return items;
}
// La foto de la nota (og:image) cuando el feed no la trae.
async function ogImage(u: string){
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 6000);
  try {
    const r = await fetch(u, { headers: { "User-Agent": UA, "Accept": "text/html" }, signal: ctl.signal });
    if (!r.ok || !r.body) return "";
    const rd = r.body.getReader(), dec = new TextDecoder(); let html = "";
    while (html.length < 300_000){ const { done, value } = await rd.read(); if (done) break; html += dec.decode(value, { stream: true }); if (/<\/head>/i.test(html)) break; }
    rd.cancel().catch(() => {});
    const m = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)(?::src)?["'][^>]*content=["']([^"']+)["']/i) || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["'](?:og:image|twitter:image)["']/i);
    const img = m ? decode(m[1]).trim().replace(/^http:\/\//, "https://") : "";
    return /^https:\/\//.test(img) && !BAD_IMG.test(img) ? img : "";
  } catch { return ""; } finally { clearTimeout(tm); }
}
// Traducción al español (MyMemory, gratis). Lo ya traducido se reutiliza (known).
async function toEs(text: string, from: string){
  if (!text) return "";
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 6000);
  try {
    const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 480))}&langpair=${from === "pt" ? "pt" : "en"}|es`, { signal: ctl.signal });
    const j = await r.json();
    const out = String(j?.responseData?.translatedText || "");
    return j?.responseStatus === 200 && out && !/MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID/i.test(out) ? decode(out) : "";
  } catch { return ""; } finally { clearTimeout(tm); }
}
const firstSentence = (x: string) => { const s = x.replace(/…$/, "").split(/(?<=[.!?])\s/)[0] || x; return (s.length > 200 ? s.slice(0, 197).replace(/\s\S*$/, "") + "…" : s).trim(); };

// ---------- Armado de los grupos de un área ----------
// known: notas ya armadas antes (con su traducción y su foto), para no traducir ni buscar fotos dos veces.
export async function armar(area: string, known: Map<string, any>, { debug = false, translate = true, boards = PIN_BOARDS[area] || [], exclude = [] as string[] } = {}){ // exclude: lo que ya muestra la otra área
  const now = Date.now(), used = new Set<string>(exclude), groups: { k: string; items: Item[] }[] = [], stats: Stat[] = [], dbg: any[] = [];
  const fechas = fechasQueVienen(), fechaRe = new RegExp(fechas.map((f) => FECHA[f]?.[3].source || f).join("|"), "i");
  for (const g of GROUPS[area] || []){
    const all = (await Promise.all(g.feeds().map((f) => readFeed(f, debug ? stats : undefined)))).flat();
    const seenU = new Set<string>(), seenT = new Set<string>(), negs: string[] = [], nope: string[] = [];
    const cands = all.filter((i) => {
      const k = i.t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().slice(0, 60);
      if (seenU.has(i.u) || seenT.has(k)) return false; seenU.add(i.u); seenT.add(k);
      if (now - Date.parse(i.d) > i.days * 864e5 || Date.parse(i.d) > now + 2 * 864e5) return false;
      if (negTitle(i.t) || NEG_X.test(i.t + " " + i.x) || fueraDeTemporada(i.t + " " + i.x)){ if (debug) negs.push(`${i.src}: ${i.t}`); return false; }
      return true;
    }).map((i) => {
      const f = feat(i.t, i.x, g.fecha ? fechaRe : undefined), ch = chainOf(i.t + " " + i.x), age = (now - Date.parse(i.d)) / 864e5;
      return { ...i, f, ok: g.need(f), chain: ch?.n || "", cc: ch?.cc || i.cc, s: g.score(f) + (i.lang === "es" ? 1 : 0) + (i.img ? 0.5 : 0) - age / 30 };
    });
    if (debug) cands.filter((i) => !i.ok).forEach((i) => nope.push(`${i.src}: ${i.t}`));
    const ok = cands.filter((i) => i.ok).sort((a, b) => b.s - a.s);
    const pick: any[] = [];
    // Pão de Açúcar siempre: su nota creativa más nueva va primero (aunque ya esté en otro grupo).
    if (g.pda){ const p = ok.filter((i) => i.f.pda && !used.has(i.u)).sort((a, b) => b.d.localeCompare(a.d))[0]; if (p) pick.push(p); }
    const per: Record<string, number> = {};
    pick.forEach((i) => { per[i.src] = (per[i.src] || 0) + 1; });
    for (const cap of [g.cap, g.cap + 2]) for (const i of ok){
      if (pick.length >= g.n + 4) break;
      if (pick.includes(i) || used.has(i.u) || (per[i.src] || 0) >= cap) continue;
      pick.push(i); per[i.src] = (per[i.src] || 0) + 1;
    }
    // Foto: la del feed o la de la nota (og:image). Sin foto no va.
    await Promise.all(pick.map(async (i) => { if (!i.img){ const k = known.get(i.u); i.img = k?.img || await ogImage(i.u); } }));
    const out = pick.filter((i) => i.img).slice(0, g.n);
    out.forEach((i) => used.add(i.u));
    const items: Item[] = await Promise.all(out.map(async (i) => {
      const base: Item = { t: i.t, u: i.u, x: firstSentence(i.x), img: i.img, d: i.d, src: i.src, lang: i.lang, chain: i.chain, cc: i.cc };
      if (i.lang === "es" || !translate) return base;
      const k = known.get(i.u); if (k?.tr) return { ...base, t: k.t, x: k.x, tr: true };
      const [t, x] = await Promise.all([toEs(i.t, i.lang), toEs(base.x, i.lang)]);
      return t ? { ...base, t, x: x || "", tr: true } : base;
    }));
    groups.push({ k: g.k, items });
    if (debug) dbg.push({ k: g.k, cands: cands.length, ok: ok.length, out: out.map((i) => `${i.s.toFixed(1)} ${i.d.slice(0, 10)} ${i.src}${i.chain ? " [" + i.chain + "]" : ""}: ${i.t}${i.img ? "" : " (sin foto)"}`),
      neg: negs.slice(0, 25), nope: nope.slice(0, 25) });
  }
  // Galería de piezas gráficas: los pines más nuevos de los tableros de Pinterest (todas sus imágenes, sin traducir).
  if (area === "dg" || area === "cm"){
    const pins = (await Promise.all(boards.slice(0, 8).map((b) => readFeed(PIN(b), debug ? stats : undefined)))).flat().filter((i) => i.img && !used.has(i.u) && !fueraDeTemporada(i.t + " " + i.x) && !PY.test(i.t + " " + i.x))
      .sort((a, b) => b.d.localeCompare(a.d));
    const per: Record<string, number> = {}, seen = new Set<string>(), out: Item[] = [];
    const max = area === "dg" ? 24 : 18; // Diseño: galería más grande, variada entre tableros (primero de a 4 por tablero)
    for (const cap of [4, 8, 99]) for (const i of pins){ if (out.length >= max) break; if (seen.has(i.u) || (per[i.pin] || 0) >= cap) continue; seen.add(i.u); per[i.pin] = (per[i.pin] || 0) + 1;
      out.push({ t: i.t.slice(0, 140), u: i.u, x: "", img: i.img, d: i.d, src: "Pinterest", lang: "es", chain: "", cc: "WW" }); }
    groups.push({ k: "pins", items: out });
  }
  return debug ? { groups, stats, dbg } : { groups };
}
// Para las pruebas.
export const __t = { feat, negTitle, NEG_X, chainOf, GROUPS, fueraDeTemporada, PY };
// Lectura de RSS compartida con noticias.ts.
export const __rss = { UA, decode, strip, tag, pickImg };
````

## `servidor/competencia.ts`

````ts
// Kit Tendencias · Competencia en Instagram (nacional e internacional).
// Sacado de Retail MKT Hub (api/referentes.js). Usa Business Discovery de Meta: con una cuenta de Instagram de empresa
// propia se leen las publicaciones públicas de otras cuentas de empresa, con sus me gusta, comentarios y seguidores.
// No usa nada de Deno ni de Node: solo fetch (sirve en Supabase Edge Functions, Vercel, Node 18+ o Deno).
//
// Qué se guarda (una entrada por cadena):
//   { name, u, cc, fol, err, posts: [ { img, link, ts, type, cap, likes, comments } ] }
// Las imágenes de Instagram vencen a los pocos días: por eso conviene leer todos los días (dos veces).

export type Post = { img: string; link: string; ts: string; type: string; cap: string; likes: number | null; comments: number | null };
export type Cuenta = { name: string; u?: string; cc?: string; fol: number | null; err: string | null; posts: Post[] };

// ===================== PARA ADAPTAR =====================
// Internacional: usuario de Instagram → [nombre de la cadena, país (2 letras, para la banderita)].
// Si un usuario no existe, queda el error en esa cadena y sigue con las demás. Pão de Açúcar va siempre primero en la pantalla.
export const INTERNACIONAL: Record<string, [string, string]> = {
  paodeacucar: ["Pão de Açúcar", "BR"], carrefourbrasil: ["Carrefour Brasil", "BR"], stmarche: ["St. Marche", "BR"],
  citymarketmx: ["City Market", "MX"],
  ametllerorigen: ["Ametller Origen", "ES"], mercadona: ["Mercadona", "ES"], elcorteingles: ["El Corte Inglés", "ES"],
  wholefoods: ["Whole Foods", "US"], traderjoes: ["Trader Joe's", "US"], target: ["Target", "US"], wegmans: ["Wegmans", "US"],
  waitrose: ["Waitrose", "GB"], marksandspencer: ["M&S Food", "GB"], tesco: ["Tesco", "GB"], sainsburys: ["Sainsbury's", "GB"],
  monoprix: ["Monoprix", "FR"], albertheijn: ["Albert Heijn", "NL"], lidlespana: ["Lidl", "DE"], jumbochile: ["Jumbo", "CL"],
};
// Nacional (Paraguay): [clave, nombre, usuarios posibles de Instagram]. Vale el primero que Instagram encuentra.
export const NACIONAL: [string, string, string[]][] = [
  ["casarica", "Casa Rica", ["casaricapy"]],
  ["real", "Real", ["cadenareal"]],
  ["luisito", "Luisito", ["hipermercadosluisitopy", "hipermercados_luisito"]],
  ["pueblo", "Pueblo", ["hiperpueblo"]],
  ["arete", "Areté", ["aretesupermercados", "aretepy"]],
  ["losjardines", "Los Jardines", ["losjardinespy"]],
  ["fortis", "Fortis", ["fortispy", "fortisparaguay"]],
  ["supermas", "SuperMás", ["supermas.py"]],
  ["kingo", "Kingo", ["kingosupermercados"]],
  ["plub", "Plub", ["somos_plub"]],
];
// ========================================================

const GRAPH = "https://graph.facebook.com/v21.0";
const conTiempo = <T>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<T>((_, no) => setTimeout(() => no(new Error("Instagram tardó demasiado")), ms))]);

async function graph(token: string, path: string, params: Record<string, string> = {}){
  const url = new URL(GRAPH + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set("access_token", token);
  const r = await fetch(url);
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok || j.error){ const e: any = new Error(j.error?.message || `HTTP ${r.status}`); e.code = j.error?.code; throw e; }
  return j;
}

// La cuenta de Instagram de empresa propia (la que hace las consultas). Si no se pasa IG_USER_ID, se busca la primera
// página de Facebook del token que tenga un Instagram de empresa vinculado.
export async function cuentaPropia(token: string, igUserId?: string){
  if (igUserId) return igUserId;
  let j: any = await graph(token, "/me/accounts", { fields: "id,name,instagram_business_account{id}", limit: "100" });
  for (let i = 0; i < 5; i++){
    const p = (j.data || []).find((x: any) => x.instagram_business_account?.id);
    if (p) return p.instagram_business_account.id as string;
    if (!j.paging?.next) break;
    j = await (await fetch(j.paging.next)).json();
  }
  throw new Error("No hay ninguna cuenta de Instagram de empresa vinculada a las páginas del token");
}

// Motivo legible de un error de Meta.
export function pistaToken(e: any){
  if (/API access deactivated|developer registration/i.test(e?.message || "")) return "Meta desactivó la cuenta de desarrollador dueña de la app: entrá a developers.facebook.com con esa cuenta y completá el registro.";
  if (e?.code === 190) return "El token de Meta venció o es inválido: generá uno nuevo.";
  if (e?.code === 10 || e?.code === 200) return "Al token le falta un permiso o la página no fue seleccionada al generarlo.";
  return null;
}

// Internacional: solo posteos y carruseles (sin reels), de los últimos 45 días, hasta 8 por cuenta (también sirven de
// “Visuales de campañas” en Tendencias). De a 5 cuentas a la vez, cada consulta con su límite de tiempo.
const I_FIELDS = (u: string) => `business_discovery.username(${u}){username,name,followers_count,media.limit(18){media_type,media_product_type,media_url,permalink,caption,timestamp,like_count,comments_count}}`;
export async function leerInternacional(token: string, me: string, { dias = 45, porCuenta = 8 } = {}){
  const desde = Date.now() - dias * 864e5, accounts: Record<string, Cuenta> = {}, summary: Record<string, number | string> = {};
  const una = async ([u, [name, cc]]: [string, [string, string]]) => {
    try {
      const j: any = await conTiempo(graph(token, `/${me}`, { fields: I_FIELDS(u) }), 9000);
      const media = j.business_discovery?.media?.data || [];
      const posts: Post[] = media
        .filter((m: any) => m.media_product_type !== "REELS" && m.media_product_type !== "STORY" && (m.media_type === "IMAGE" || m.media_type === "CAROUSEL_ALBUM"))
        .filter((m: any) => m.media_url && /^https:\/\//.test(m.media_url) && new Date(m.timestamp).getTime() >= desde)
        .slice(0, porCuenta)
        .map((m: any) => ({ img: m.media_url, link: m.permalink, ts: m.timestamp, type: m.media_type === "CAROUSEL_ALBUM" ? "Carrusel" : "Post", cap: Array.from(String(m.caption || "")).slice(0, 160).join(""),
          likes: Number.isFinite(m.like_count) ? m.like_count : null, comments: Number.isFinite(m.comments_count) ? m.comments_count : null }));
      const fol = j.business_discovery?.followers_count;
      accounts[u] = { name, u, cc, err: null, fol: Number.isFinite(fol) ? fol : null, posts };
      summary[u] = posts.length;
    } catch (e: any){
      accounts[u] = { name, u, cc, err: e.message, fol: null, posts: [] };
      summary[u] = "error";
    }
  };
  const lista = Object.entries(INTERNACIONAL);
  for (let i = 0; i < lista.length; i += 5) await Promise.all(lista.slice(i, i + 5).map(una));
  return { updated: new Date().toISOString(), accounts, summary };
}

// Nacional: todo lo de los últimos 40 días (posteos, carruseles, reels y videos), hasta 30 por cadena.
const L_FIELDS = (u: string) => `business_discovery.username(${u}){username,name,followers_count,media_count,media.limit(30){media_type,media_product_type,media_url,thumbnail_url,permalink,caption,timestamp,like_count,comments_count}}`;
const L_TYPE = (m: any) => m.media_product_type === "REELS" ? "Reel" : m.media_type === "CAROUSEL_ALBUM" ? "Carrusel" : m.media_type === "VIDEO" ? "Video" : "Post";
export async function leerNacional(token: string, me: string, { dias = 40, porCuenta = 30 } = {}){
  const desde = Date.now() - dias * 864e5, accounts: Record<string, Cuenta> = {}, summary: Record<string, number | string> = {};
  await Promise.all(NACIONAL.map(async ([k, name, users]) => {
    let err: string | null = null;
    for (const u of users){
      try {
        const j: any = await conTiempo(graph(token, `/${me}`, { fields: L_FIELDS(u) }), 8000), bd = j.business_discovery || {};
        const posts: Post[] = (bd.media?.data || [])
          .filter((m: any) => m.media_product_type !== "STORY" && new Date(m.timestamp).getTime() >= desde)
          .map((m: any) => ({ img: /^https:\/\//.test(m.thumbnail_url || "") ? m.thumbnail_url : /^https:\/\//.test(m.media_url || "") && m.media_type !== "VIDEO" ? m.media_url : "",
            link: m.permalink, ts: m.timestamp, type: L_TYPE(m), cap: Array.from(String(m.caption || "")).slice(0, 400).join(""),
            likes: Number.isFinite(m.like_count) ? m.like_count : null, comments: Number.isFinite(m.comments_count) ? m.comments_count : null }))
          .slice(0, porCuenta);
        accounts[k] = { name, u: bd.username || u, fol: Number.isFinite(bd.followers_count) ? bd.followers_count : null, err: null, posts };
        summary[k] = posts.length; return;
      } catch (e: any){ err = e.message; }
    }
    accounts[k] = { name, u: users[0], fol: null, err: err || "No se encontró la cuenta", posts: [] };
    summary[k] = "error";
  }));
  return { updated: new Date().toISOString(), accounts, summary };
}
````

## `servidor/index.ts`

````ts
// Kit Tendencias · función del servidor (Supabase Edge Function "kit-tendencias").
// Junta Tendencias (tendencias.ts) y Competencia en Instagram (competencia.ts), y guarda lo armado en la tabla kit_cache
// (ver tablas.sql) para no repetir el trabajo. No necesita librerías: habla con Supabase por su API REST.
//
// Pedidos (POST, JSON { accion, ... }), con la sesión de la persona (Authorization: Bearer <token de Supabase>)
// o con el secreto del cron (cabecera x-cron-secret):
//   { accion:"tendencias", area:"dg"|"cm"|"ideas", force? }   → { ok, groups, at }   (se renueva sola cada 3 horas)
//   { accion:"competencia" }                                  → { ok, internacional, nacional }
//   { accion:"competencia_actualizar", set:"intl"|"local"|"ambos" } → lee Instagram ahora y guarda (cron o “Actualizar”)
//
// Secretos de la función (Supabase → Edge Functions → Secrets). SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY ya vienen solos.
//   META_TOKEN          token de Meta con acceso a una página de Facebook que tenga un Instagram de empresa vinculado
//   IG_USER_ID          (opcional) id de ese Instagram de empresa; si no está, se busca solo
//   CRON_SECRET         (opcional) texto largo inventado, para que el cron pueda pedir “competencia_actualizar”
//   PINTEREST_TABLEROS  (opcional) tableros propios para la galería, separados por coma: usuario/tablero,usuario/tablero
// Publicar sin verificación de JWT (la función revisa la sesión por su cuenta, y así el cron puede llamarla):
//   supabase functions deploy kit-tendencias --no-verify-jwt
import { armar } from "./tendencias.ts";
import { cuentaPropia, leerInternacional, leerNacional, pistaToken } from "./competencia.ts";

const env = (k: string) => Deno.env.get(k) || "";
const SB = env("SUPABASE_URL"), SR = env("SUPABASE_SERVICE_ROLE_KEY");
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };

// ---------- Tabla kit_cache (clave → data) ----------
async function leer(claves: string[]): Promise<Record<string, any>>{
  const r = await fetch(`${SB}/rest/v1/kit_cache?select=clave,data&clave=in.(${claves.map((c) => `"${c}"`).join(",")})`, { headers: H });
  if (!r.ok) throw new Error(`Supabase: ${(await r.text()).slice(0, 200)}`);
  const out: Record<string, any> = {}; for (const x of await r.json()) out[x.clave] = x.data; return out;
}
async function guardar(clave: string, data: unknown){
  const r = await fetch(`${SB}/rest/v1/kit_cache?on_conflict=clave`, { method: "POST", headers: { ...H, Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ clave, data, updated_at: new Date().toISOString() }) });
  if (!r.ok) throw new Error(`Supabase: ${(await r.text()).slice(0, 200)}`);
}
// La persona que llama (cualquier usuario con sesión iniciada en la app).
async function usuario(token: string){
  if (!token || token === SR) return null;
  const r = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: SR, Authorization: `Bearer ${token}` } }).catch(() => null);
  return r && r.ok ? await r.json() : null;
}

// ---------- Tendencias: se guarda en kit_cache (tendencias:<área>) y se renueva cada 3 horas ----------
// Las traducciones y fotos ya buscadas se reutilizan; Diseño y CM no repiten lo que ya muestra la otra área.
const TTL = 3 * 3600e3, FORZAR_MIN = 10 * 60e3, V = 6;
async function tendencias(area: string, force: boolean){
  const claves = ["tendencias:dg", "tendencias:cm", "tendencias:ideas"], rows = await leer(claves), prev = rows[`tendencias:${area}`];
  const edad = Date.now() - (prev?.at || 0);
  if (prev?.groups && prev.v === V && (edad < TTL && !force || edad < FORZAR_MIN)) return prev; // “Actualizar” como mucho cada 10 minutos
  const known = new Map<string, any>();
  Object.values(rows).forEach((d: any) => (d?.groups || []).forEach((g: any) => (g.items || []).forEach((i: any) => known.set(i.u, i))));
  const other = area === "dg" ? "tendencias:cm" : area === "cm" ? "tendencias:dg" : "";
  const exclude = ((rows[other]?.groups) || []).flatMap((g: any) => (g.items || []).map((i: any) => i.u));
  const boards = env("PINTEREST_TABLEROS").split(",").map((b) => b.trim()).filter((b) => /^[^/\s]{1,60}\/[^/\s]{1,100}$/.test(b)).slice(0, 8);
  const { groups } = await armar(area, known, { exclude, ...(boards.length ? { boards } : {}) });
  if (groups.some((g) => g.items.length)){ const data = { v: V, at: Date.now(), groups }; await guardar(`tendencias:${area}`, data); return data; }
  return prev?.groups ? prev : { v: V, at: 0, groups: [] };
}

// ---------- Competencia: Instagram de las cadenas (internacional y nacional) ----------
async function competenciaActualizar(set: string, deUsuario: boolean){
  const token = env("META_TOKEN");
  if (!token) return { ok: false, error: "Falta el secreto META_TOKEN en la función" };
  const sets = set === "ambos" ? ["intl", "local"] : [set === "local" ? "local" : "intl"];
  if (deUsuario){ // desde la app: como mucho cada 15 minutos
    const rows = await leer(sets.map((s) => s === "local" ? "competencia:nacional" : "competencia:internacional"));
    if (Object.values(rows).every((d: any) => d?.updated && Date.now() - Date.parse(d.updated) < 15 * 60e3)) return { ok: true, skipped: true };
  }
  try {
    const me = await cuentaPropia(token, env("IG_USER_ID") || undefined), summary: Record<string, unknown> = {};
    for (const s of sets){
      const r = s === "local" ? await leerNacional(token, me) : await leerInternacional(token, me);
      summary[s] = r.summary;
      await guardar(s === "local" ? "competencia:nacional" : "competencia:internacional", { updated: r.updated, accounts: r.accounts });
    }
    return { ok: true, summary };
  } catch (e: any){ return { ok: false, error: e.message, hint: pistaToken(e) }; }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "Método no permitido" }, 405);
  let b: any; try { b = await req.json(); } catch { return json({ ok: false, error: "Pedido inválido" }, 400); }
  const cron = !!env("CRON_SECRET") && req.headers.get("x-cron-secret") === env("CRON_SECRET");
  const user = cron ? null : await usuario((req.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""));
  if (!cron && !user) return json({ ok: false, error: "Iniciá sesión en la app" }, 401);
  try {
    switch (b?.accion){
      case "tendencias": {
        const area = b.area === "cm" ? "cm" : b.area === "ideas" ? "ideas" : "dg";
        const d = await tendencias(area, !!b.force);
        return d.groups.some((g: any) => g.items.length) ? json({ ok: true, groups: d.groups, at: d.at }) : json({ ok: false, error: "No se pudieron traer las novedades" });
      }
      case "competencia": {
        const rows = await leer(["competencia:internacional", "competencia:nacional"]);
        return json({ ok: true, internacional: rows["competencia:internacional"] || null, nacional: rows["competencia:nacional"] || null });
      }
      case "competencia_actualizar":
        return json(await competenciaActualizar(String(b.set || "ambos"), !cron));
    }
    return json({ ok: false, error: "Acción desconocida" }, 400);
  } catch (e: any){
    console.error("[kit-tendencias]", b?.accion, e?.message);
    return json({ ok: false, error: e?.message || "No se pudo completar" });
  }
});
````

## `servidor/tablas.sql`

````sql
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
````

## `pantalla/kit-ui.js`

````js
/* Kit Tendencias · pantallas de Tendencias (Diseño gráfico o CM) y Competencia (nacional e internacional).
   Sacado de Retail MKT Hub (index.html: pTend y pCompNac), con la misma lógica, textos y diseño.
   JavaScript puro: sin librerías ni compilación. Los íconos son de Lucide (se cargan solos desde el CDN).

   Uso:
     <link rel="stylesheet" href="estilos.css">
     <script src="kit-ui.js"></script>
     <div id="tendencias"></div>  <div id="competencia"></div>
     <script>
       // api(body) → Promise<json>: llama a la función "kit-tendencias" con la sesión de la persona. Con supabase-js:
       const api = body => supabase.functions.invoke("kit-tendencias", { body }).then(r => r.data || { ok:false, error:r.error?.message });
       KitTendencias.montarTendencias(document.getElementById("tendencias"), { api, area:"dg", puedeActualizar:true });
       KitTendencias.montarCompetencia(document.getElementById("competencia"), { api, puedeActualizar:true });
     </script>
   Cada montar… devuelve { recargar(), destruir() }. Todo el HTML va dentro de <div class="kit">, y el CSS solo afecta eso.
*/
(function(){
"use strict";

// ============================== PARA ADAPTAR ==============================
const CONFIG = {
  zona: "America/Asuncion",            // zona horaria de las fechas (día de cada publicación, “hoy”)
  locale: "es-PY",                     // formato de fechas
  paisNombre: "Paraguay",              // nombre de la pestaña de la competencia nacional
  fijoInternacional: "paodeacucar",    // cuenta de Instagram que va siempre primero (★) en Internacional
  iconosCDN: "https://cdn.jsdelivr.net/npm/lucide@0.468.0/dist/umd/lucide.min.js", // "" si la app ya carga Lucide
};
// ==========================================================================

// ------------------------------ COMÚN ------------------------------
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const safeUrl = u => /^https?:\/\//i.test(String(u || "")) ? String(u) : "";
// Imágenes: además de https, las data:image (las usan los datos de ejemplo; dentro de <img> no ejecutan nada).
const safeImg = u => safeUrl(u) || (/^data:image\/(png|jpe?g|webp|gif|svg\+xml)[;,]/i.test(String(u || "")) ? String(u) : "");
const isNum = v => typeof v === "number" && isFinite(v);
const dots = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const rclFold = t => String(t || "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
const fechaLocal = ts => new Intl.DateTimeFormat("en-CA", { timeZone:CONFIG.zona }).format(new Date(ts)); // AAAA-MM-DD
const hoyISO = () => fechaLocal(Date.now());
const addDays = (d, k) => { const x = new Date(d + "T12:00"); x.setDate(x.getDate() + k); return x.toISOString().slice(0, 10); };
const dm = d => d.slice(8, 10) + "/" + d.slice(5, 7);
const WEEKDAYS = ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"];
const wdOf = d => (new Date(d + "T12:00").getDay() + 6) % 7; // 0 = lunes
const dayTxt = d => `${WEEKDAYS[wdOf(d)].toLowerCase()} ${+d.slice(8)}`;
const cuando = iso => { const p = new Intl.DateTimeFormat(CONFIG.locale, { timeZone:CONFIG.zona, day:"2-digit", month:"2-digit", hour:"2-digit", minute:"2-digit", hour12:false }).formatToParts(new Date(iso)), g = t => (p.find(x => x.type === t) || {}).value || "";
  return `el ${g("day")}/${g("month")} a las ${g("hour")}:${g("minute")}`; };
const lcFirst = t => t ? t[0].toLowerCase() + t.slice(1) : t;
// Banderita del país (LA = Latinoamérica, WW = mundo).
const CC_NAME = { BR:"Brasil", MX:"México", ES:"España", US:"Estados Unidos", GB:"Reino Unido", FR:"Francia", NL:"Países Bajos", DE:"Alemania", CL:"Chile", AR:"Argentina", CN:"China", JP:"Japón", KR:"Corea del Sur", CO:"Colombia", AU:"Australia", PY:"Paraguay", LA:"Latinoamérica", WW:"Mundo" };
const flagOf = cc => cc === "LA" ? "🌎" : cc === "WW" || !/^[A-Z]{2}$/.test(cc || "") ? "🌍" : String.fromCodePoint(...[...cc].map(ch => 0x1f1a5 + ch.charCodeAt(0)));
// Íconos de Lucide: <i data-lucide="nombre"> que createIcons() cambia por el dibujo.
const icon = n => `<i data-lucide="${n}" aria-hidden="true"></i>`;
const pmIco = n => `<span class="pmi">${icon(n)}</span>`;
let lucidePedido = false;
function pintarIconos(){
  if (window.lucide?.createIcons){ try { window.lucide.createIcons(); } catch {} return; }
  if (lucidePedido || !CONFIG.iconosCDN) return; lucidePedido = true;
  const s = document.createElement("script"); s.src = CONFIG.iconosCDN; s.async = true; s.onload = pintarIconos; document.head.appendChild(s);
}
const viewTabs = (views, cur, attr) => `<div class="vtabs" role="tablist">${views.map(([k, l, ic]) => `<button type="button" role="tab" aria-selected="${cur === k}" class="vtab${cur === k ? " on" : ""}" ${attr}="${k}">${icon(ic)}<span>${l}</span></button>`).join("")}</div>`;
// Imagen que no carga (las de Instagram vencen): data-fb="card" saca la tarjeta, "ph" pone un cuadro con “IG”, si no, se saca la imagen.
// Sin onerror en el HTML, así funciona aunque la app tenga una política de seguridad (CSP) estricta.
function imagenesRotas(el, signal){
  el.addEventListener("error", e => { const im = e.target; if (!im || im.tagName !== "IMG") return;
    const k = im.dataset.fb;
    if (k === "card") (im.closest(".tcard,.vimg") || im).remove();
    else if (k === "ph"){ const s = document.createElement("span"); s.className = im.className + " ph"; s.textContent = "IG"; im.replaceWith(s); }
    else im.remove(); }, { capture:true, signal });
}
const getLS = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const setLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

// Competencia: lo comparten las dos pantallas (Tendencias usa la internacional como “Visuales de campañas”).
const comp = { at:0, p:null, data:null };
function cargarCompetencia(api, force){
  if (!force && comp.p && Date.now() - comp.at < 5 * 60e3) return comp.p;
  comp.at = Date.now();
  comp.p = Promise.resolve().then(() => api({ accion:"competencia" })).then(j => { if (j?.ok){ comp.data = j; return j; } return comp.data || { ok:false, error:j?.error || "No se pudo leer la competencia" }; })
    .catch(e => comp.data || { ok:false, error:e?.message || "Sin conexión" });
  return comp.p;
}
async function actualizarCompetencia(api, set){
  let j; try { j = await api({ accion:"competencia_actualizar", set }); } catch (e) { j = { ok:false, error:e?.message || "Sin conexión" }; }
  if (j?.ok) await cargarCompetencia(api, true);
  return j;
}

// ------------------------------ TENDENCIAS ------------------------------
// Las 10 novedades más llamativas para Diseño (campañas, packaging, punto de venta) o para CM (campañas y redes), tomadas de
// medios especializados por la función del servidor (se actualiza sola cada 3 horas). Cada una abre su nota.
const TREND_LINKS = {
  dg:[["Brandemia","https://www.brandemia.org/","Branding y nuevas identidades, en español"],["Gràffica","https://graffica.info/","Diseño gráfico y tipografía, en español"],["The Dieline","https://thedieline.com/","Packaging de todo el mundo"],["Behance","https://www.behance.net/search/projects?search=supermercado%20branding","Branding de supermercados"],["Pinterest","https://www.pinterest.com/search/pins/?q=folleto%20ofertas%20supermercado","Folletos y ofertas de supermercados"]],
  cm:[["TikTok Creative Center","https://ads.tiktok.com/business/creativecenter/inspiration/popular/hashtag/pc/es","Hashtags, canciones y videos en tendencia"],["Biblioteca de anuncios de Meta","https://www.facebook.com/ads/library/","Los anuncios activos de cualquier supermercado"],["Marketing Directo","https://www.marketingdirecto.com/","Campañas y marketing en español"],["Roastbrief","https://roastbrief.com.mx/","Creatividad y publicidad en Latinoamérica"],["LatamClick","https://www.latamclick.com/","Marketing digital en Latinoamérica"]],
};
const TREND_TTL = 3 * 3600e3;
// Fechas comerciales de Paraguay y Latinoamérica (PARA ADAPTAR): cuándo empezar a diseñar, ideas y búsquedas de referencias.
const nthDow = (y, m, dow, n) => { const d = new Date(y, m - 1, 1); d.setDate(1 + ((dow - d.getDay() + 7) % 7) + (n - 1) * 7); return d; };
const easter = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, mo - 1, da); };
const SEASONS = [
  { t:"Vuelta a clases", ic:"backpack", d:y => new Date(y, 1, 20), lead:45, dg:"Útiles, mochilas y loncheras. Colores primarios, cuadernos y letras de tiza.", cm:"Checklist de útiles, “armá la lonchera” en reels y sorteo de mochilas.", q:"vuelta a clases supermercado" },
  { t:"San Valentín", ic:"heart", d:y => new Date(y, 1, 14), lead:25, dg:"Rojos y rosas, corazones simples, chocolates, vinos y flores.", cm:"Cena para dos con productos de la tienda; trends de parejas.", q:"san valentin supermercado" },
  { t:"Carnaval", ic:"party-popper", d:y => { const e = easter(y); e.setDate(e.getDate() - 47); return e; }, lead:25, dg:"Colores saturados, papel picado, espuma y snacks.", cm:"Kit de carnaval, bebidas y snacks para el finde largo.", q:"carnaval ofertas supermercado" },
  { t:"Pascua", ic:"egg", d:easter, lead:35, dg:"Huevos de chocolate, chipa y sopa, tonos pastel y conejos.", cm:"Recetas de Semana Santa (chipa, sopa paraguaya) y huevos de Pascua.", q:"pascua huevos chocolate supermercado" },
  { t:"Día de la Madre (PY)", ic:"flower", d:y => new Date(y, 4, 15), lead:30, dg:"Flores, tonos cálidos, regalos y desayunos.", cm:"Historias de mamás del equipo, sorteo de canasta, ideas de regalo.", q:"dia de la madre supermercado" },
  { t:"Día del Padre (PY)", ic:"gift", d:y => nthDow(y, 6, 0, 2), lead:30, dg:"Asado, bebidas y herramientas; azules y texturas de madera.", cm:"El kit del asado perfecto, recetas a la parrilla.", q:"dia del padre asado supermercado" },
  { t:"San Juan", ic:"flame", d:y => new Date(y, 5, 24), lead:25, dg:"Fuego, comidas típicas (pastel mandi’o, kosereva, mbeju), juegos tradicionales.", cm:"Recetas sanjuaninas y juegos (yvyra syi, paila jeré).", q:"san juan fiesta paraguay" },
  { t:"Vacaciones de invierno", ic:"snowflake", d:y => new Date(y, 6, 1), lead:25, dg:"Bebidas calientes, sopas, mantas; azules fríos.", cm:"Planes en casa con niños, recetas de invierno.", q:"vacaciones de invierno ofertas" },
  { t:"Día de la Amistad", ic:"smile", d:y => new Date(y, 6, 30), lead:20, dg:"Picadas para compartir, colores alegres.", cm:"“Etiquetá a tu amigo” y combos para compartir.", q:"dia de la amistad picada" },
  { t:"Día del Niño (PY)", ic:"toy-brick", d:y => new Date(y, 7, 16), lead:30, dg:"Juguetes, golosinas, colores vivos e ilustración.", cm:"Juguetes destacados, sorteos y videos con niños.", q:"dia del niño juguetes supermercado" },
  { t:"Primavera y Día de la Juventud", ic:"sprout", d:y => new Date(y, 8, 21), lead:25, dg:"Flores, verdes frescos, picnic y bebidas.", cm:"Picnic de primavera, playlists y bebidas.", q:"primavera picnic supermercado" },
  { t:"Halloween", ic:"ghost", d:y => new Date(y, 9, 31), lead:25, dg:"Naranja y negro, calabazas, golosinas y disfraces.", cm:"Recetas terroríficas, “dulce o truco” y disfraces del equipo.", q:"halloween supermercado golosinas" },
  { t:"Black Friday", ic:"tag", d:y => { const d = nthDow(y, 11, 4, 4); d.setDate(d.getDate() + 1); return d; }, lead:30, dg:"Negro con un color fuerte, porcentajes grandes y cuenta regresiva.", cm:"Cuenta regresiva, avances de ofertas y recordatorios.", q:"black friday supermercado ofertas" },
  { t:"Verano", ic:"sun", d:y => new Date(y, 11, 21), lead:60, dg:"Sol, piletas, frutas, bebidas frías y protector solar.", cm:"Tereré, recetas frescas y planes de verano.", q:"verano ofertas supermercado" },
  { t:"Navidad", ic:"tree-pine", d:y => new Date(y, 11, 25), lead:45, dg:"Rojo, verde y dorado, mesa navideña, clericó, sidra y pan dulce.", cm:"Armado de la mesa, recetas navideñas, cuenta regresiva y regalos.", q:"navidad supermercado folleto" },
  { t:"Año Nuevo", ic:"sparkles", d:y => new Date(y, 11, 31), lead:30, dg:"Dorado y negro, brindis, burbujas y fuegos artificiales.", cm:"Brindis, cena de fin de año y deseos del equipo.", q:"año nuevo brindis supermercado" },
];
function seasonsAhead(n = 8){
  const t0 = new Date(hoyISO() + "T12:00"), y = t0.getFullYear(), out = [];
  [y, y + 1].forEach(yy => SEASONS.forEach(s => { const d = s.d(yy); d.setHours(12); const days = Math.round((d - t0) / 864e5); if (days >= -2) out.push({ ...s, date:d, days }); }));
  return out.sort((a, b) => a.days - b.days).slice(0, n);
}
const seasonLinks = q => [["Pinterest", `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(q)}`], ["Behance", `https://www.behance.net/search/projects?search=${encodeURIComponent(q)}`], ["Google Imágenes", `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(q + " flyer")}`]];
function seasonCard(s, ar, i){
  const start = new Date(s.date); start.setDate(start.getDate() - s.lead); const startDays = Math.round((start - new Date(hoyISO() + "T12:00")) / 864e5);
  const when = s.days <= 0 ? "¡Es hoy!" : s.days === 1 ? "Mañana" : `En ${s.days} días`;
  const go = startDays <= 0 ? `<span class="sgo now">${icon("zap")} ${s.days <= 0 ? "En curso" : "Ya es momento de diseñarlo"}</span>` : `<span class="sgo">${icon("calendar-clock")} Empezar el ${start.toLocaleDateString(CONFIG.locale, { day:"numeric", month:"short" })}</span>`;
  return `<article class="scard" style="--i:${i}"><div class="shead"><span class="sic">${icon(s.ic)}</span><div><b>${s.t}</b><small>${s.date.toLocaleDateString(CONFIG.locale, { weekday:"short", day:"numeric", month:"long" })} · ${when}</small></div></div>
    ${go}<p>${ar === "dg" ? s.dg : s.cm}</p><div class="slinks">${seasonLinks(s.q).map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${n} ${icon("arrow-up-right")}</a>`).join("")}</div></article>`;
}
// La idea principal de una nota en una frase (si el servidor no trajo resumen).
const IDEAS = [
  [/navidad|christmas|holiday|festiv/i, "campaña de Navidad"], [/black friday|cyber/i, "ofertas de Black Friday"], [/halloween/i, "campaña de Halloween"],
  [/sosten|sustain|verde|green|eco\b|ecol|recicl|recycl|plastic/i, "estrategia verde y sostenible"], [/packag|envase|etiqueta|label/i, "nuevo packaging"],
  [/rebrand|nueva imagen|identidad|identity|logo/i, "renovación de su marca"], [/marca propia|marca blanca|private label|own.brand/i, "su marca propia"],
  [/tienda|store|local|flagship|visual merchandising|interior/i, "diseño de tienda"], [/tiktok|reel|video|youtube/i, "videos cortos en redes"],
  [/influencer|creador|creator|embajador/i, "contenido con creadores"], [/viral|meme|trend/i, "un contenido que se hizo viral"], [/instagram|facebook|redes|social/i, "su comunicación en redes"],
  [/app|digital|online|e-?commerce|delivery|entrega/i, "su canal digital"], [/precio|price|oferta|descuento|promo|discount/i, "precios y promociones"],
  [/campa|campaign|anuncio|spot|advert|publicidad/i, "una nueva campaña"],
];
function trendIdea(x){
  if (x.x) return x.x;
  const t = x.t || "", hits = []; for (const [re, d] of IDEAS) if (re.test(t) && hits.length < 2 && !hits.includes(d)) hits.push(d);
  if (!hits.length) return "";
  return `${x.chain || "La marca"} apuesta por ${hits.join(" y ")}${/2027/.test(t) ? " para 2027" : /2026/.test(t) ? " para 2026" : ""}.`;
}
// Cadenas de referencia de cada equipo (con su país): cada una abre ejemplos de sus campañas en Google Imágenes.
const REF_CHAINS = {
  dg:{ top:[["Ametller Origen","ES"],["Pão de Açúcar","BR"],["St. Marche","BR"],["City Market","MX"],["OXXO","MX"],["Monoprix","FR"],["Waitrose","GB"],["M&S Food","GB"],["Whole Foods","US"],["Trader Joe's","US"],["Target","US"],["Albert Heijn","NL"],["Freshippo / Hema","CN"],["Jumbo","CL"]],
    more:[["Zona Sul","BR"],["Carrefour Brasil","BR"],["La Comer","MX"],["Chedraui","MX"],["Walmart México","MX"],["Soriana","MX"],["El Corte Inglés","ES"],["Hipercor","ES"],["Supercor","ES"],["Mercadona","ES"],["Bonpreu","ES"],["Esclat","ES"],["Carrefour España","ES"],["Walmart","US"],["Wegmans","US"],["Sprouts","US"],["Tesco","GB"],["Sainsbury's","GB"],["Carrefour","FR"],["Líder","CL"],["Tottus","CL"],["Unimarc","CL"],["Jumbo Argentina","AR"],["Coto","AR"],["Carrefour Argentina","AR"],["Día","AR"],["Olé","CN"],["Sam's Club China","CN"],["AEON","JP"],["Emart","KR"]],
    q:"supermercado campaña cartelería packaging" },
  cm:{ top:[["OXXO","MX"],["Pão de Açúcar","BR"],["Walmart","US"],["Target","US"],["Trader Joe's","US"],["Whole Foods","US"],["Aldi","DE"],["Lidl","DE"],["Carrefour","FR"],["Tesco","GB"],["Waitrose","GB"],["M&S Food","GB"],["Mercadona","ES"],["Ametller Origen","ES"],["Jumbo Chile","CL"],["Líder","CL"],["Tottus","CL"],["Unimarc","CL"],["Jumbo Argentina","AR"],["Coto","AR"],["City Market","MX"],["La Comer","MX"],["Chedraui","MX"],["Soriana","MX"],["Freshippo / Hema","CN"]],
    more:[], q:"supermercado instagram tiktok campaña" },
};
const refLink = (n, ar) => `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(n.replace(" / ", " ") + " " + REF_CHAINS[ar].q)}`;
const refChip = ar => ([n, cc]) => `<a class="rchip" href="${refLink(n, ar)}" target="_blank" rel="noopener noreferrer" title="${esc(CC_NAME[cc] || "")}: ver campañas de ${esc(n)}"><span class="rflag">${flagOf(cc)}</span>${esc(n)}</a>`;
function refStrip(ar){
  const R = REF_CHAINS[ar];
  return `<section class="tsec"><div class="tsec-h"><span class="tsec-ic">${icon("star")}</span><div><h2>Cadenas de referencia</h2><p>${ar === "dg" ? "Las que miramos para diseño y retail visual" : "Las que miramos para contenidos y redes"}. Tocá una para ver ejemplos de sus campañas.</p></div></div>
    <div class="rchips">${R.top.map(refChip(ar)).join("")}</div>
    ${R.more.length ? `<details class="rmore"><summary>Ver ${R.more.length} cadenas más</summary><div class="rchips">${R.more.map(refChip(ar)).join("")}</div></details>` : ""}</section>`;
}
// Fechas del calendario (mes, 0 = enero): lo de una fecha que no viene en los próximos 3 meses no se muestra (PARA ADAPTAR).
const EVENTOS_PY = [[/d[ií]a del trabajador|1 de mayo|labou?r day/i, [4]], [/d[ií]a de la madre|d[ií]a de las madres|dia das m[aã]es|mother'?s day/i, [4]], [/d[ií]a del padre|dia dos pais|father'?s day/i, [5]],
  [/san juan|festas? juninas?/i, [5]], [/d[ií]a del amigo|d[ií]a de la amistad|dia do amigo/i, [6]], [/d[ií]a del ni[ñn]o|dia das crian[cç]as/i, [7]], [/primavera|d[ií]a de la juventud|d[ií]a del estudiante/i, [8]],
  [/halloween|dia das bruxas/i, [9]], [/octubre rosa|outubro rosa|pink october|c[aá]ncer de mama/i, [9]], [/black friday|cyber monday/i, [10]], [/navidad|navide[ñn]|christmas|xmas|\bnatal\b|pap[aá] noel/i, [11]],
  [/a[ñn]o nuevo|ano novo|new year/i, [11, 0]], [/san valent[ií]n|valentine|enamorados|dia dos namorados/i, [1]], [/carnaval|carnival/i, [1]], [/vuelta a clases|back to school|volta [àa]s aulas/i, [1]], [/pascua|easter|p[aá]scoa|semana santa/i, [2, 3]]];
function fueraDeTemporada(txt){ const m = new Date().getMonth(), ok = [m, (m + 1) % 12, (m + 2) % 12]; return EVENTOS_PY.some(([re, ms]) => re.test(txt) && !ms.some(x => ok.includes(x))); }
// La inspiración es internacional: lo que habla de Paraguay (o de nuestras marcas) no se muestra en las galerías (PARA ADAPTAR).
const PY_RE = /paragu|asunci[oó]n|ciudad del este|encarnaci[oó]n|san lorenzo|fernando de la mora|lambar[eé]|\.com\.py|\bpy\b|superseis|delimarket|biggie|salemma|casa rica|guaran[ií]|\bgs\.?\s?\d/i;
// Google Imágenes: búsquedas listas (sin ID de Programmable Search, se abre Google Imágenes con lo del último mes).
const GQ = { dg:["Pão de Açúcar campanha","supermercado afiche ofertas","supermarket poster design","folleto supermercado diseño","packaging marca propia supermercado","cartelería punto de venta supermercado","Navidad supermercado campaña gráfica"],
  cm:["Pão de Açúcar instagram","supermercado post instagram","carrusel instagram supermercado","supermarket social media post","supermercado Halloween redes","Black Friday supermercado post","ideas de contenido supermercado"] };
const gOpen = q => `https://www.google.com/search?tbm=isch&tbs=qdr:m&q=${encodeURIComponent(q)}`;
const TREND_GROUPS = {
  dg:{ super:["shopping-bag","Campañas visuales","Campañas gráficas, piezas, packaging y rediseños de supermercados: ideas para tus próximas gráficas."], insp:["store","Punto de venta y packaging","Exhibición, cartelería, góndolas, tiendas y marca propia de supermercados."] },
  cm:{ super:["shopping-cart","Contenidos que funcionan","Lo que hacen en redes los supermercados y marcas de consumo: TikToks, reels, carruseles y campañas virales, para nuevas ideas de contenido."], redes:["calendar-heart","Campañas y contenidos por fecha","Cómo comunican los supermercados las fechas que vienen (Navidad, Black Friday, Día de la Madre…) en redes y en tienda."] },
};

function montarTendencias(el, opt = {}){
  const ar = opt.area === "cm" ? "cm" : "dg", dg = ar === "dg", api = opt.api, ac = new AbortController(), LS = "kit-tend-" + ar;
  const st = { c:getLS(LS), busy:false, vis:"Todas", gq:"", refs:null, refsBusy:false, refsAuto:false };
  let gHost = null, gLoading = false;
  const gcseId = () => /^[a-z0-9:_-]{8,64}$/i.test(opt.gcse || "") ? opt.gcse : "";

  async function cargar(force){
    st.busy = true; pintar();
    let j; try { j = await api({ accion:"tendencias", area:ar, force:!!force }); } catch (e) { j = { ok:false, error:e?.message }; }
    st.busy = false;
    if (j?.ok && Array.isArray(j.groups)){ st.c = { at:j.at || Date.now(), groups:j.groups }; setLS(LS, st.c); }
    else st.c = { ...(st.c || { groups:[] }), err:j?.error || "No se pudieron traer las novedades" };
    pintar();
  }
  // Posteos de Instagram de los supermercados de referencia (la competencia internacional). Si tienen más de 20 horas
  // y la persona puede actualizar, se piden solos una vez.
  async function refs(force){
    const j = await cargarCompetencia(api, force); st.refs = j?.internacional || null; pintar();
    const age = st.refs?.updated ? Date.now() - Date.parse(st.refs.updated) : Infinity;
    if (opt.puedeActualizar && !st.refsAuto && age > 20 * 3600e3){ st.refsAuto = true; refsUp(); }
  }
  async function refsUp(){
    if (st.refsBusy) return; st.refsBusy = true; pintar();
    const j = await actualizarCompetencia(api, "intl"); st.refsBusy = false;
    if (j?.ok) st.refs = comp.data?.internacional || st.refs; pintar();
  }
  function gcseMount(){
    const slot = el.querySelector("#kitGcse"), cx = gcseId(); if (!slot || !cx) return;
    if (!gHost){ gHost = document.createElement("div"); gHost.innerHTML = `<div id="kitGcseRes"></div>`; }
    slot.appendChild(gHost);
    const run = () => { const g = window.google?.search?.cse?.element; if (!g) return;
      if (!g.getElement("kittend")) g.render({ div:"kitGcseRes", tag:"searchresults-only", gname:"kittend", attributes:{ defaultToImageSearch:true, disableWebSearch:true, enableImageSearch:true, imageSearchLayout:"popup", linkTarget:"_blank" } });
      const q = st.gq || GQ[ar][0]; if (gHost.dataset.q !== q){ gHost.dataset.q = q; g.getElement("kittend").execute(q); } };
    if (window.google?.search?.cse?.element) return run();
    if (gLoading) return; gLoading = true;
    window.__gcse = { parsetags:"explicit", initializationCallback:run };
    const sc = document.createElement("script"); sc.async = true; sc.src = "https://cse.google.com/cse.js?cx=" + encodeURIComponent(cx); document.head.appendChild(sc);
  }

  function html(){
    const c = st.c, busy = st.busy, groups = c?.groups || [];
    const when = d => { const t = new Date(d); if (isNaN(t)) return ""; const n = Math.round((Date.now() - t) / 864e5); return n <= 0 ? "Hoy" : n === 1 ? "Ayer" : n < 30 ? `Hace ${n} días` : t.toLocaleDateString(CONFIG.locale, { day:"numeric", month:"short" }); };
    const card = (x, i) => { const u = safeUrl(x.u), img = safeImg(x.img), cc = x.cc || "WW", idea = trendIdea(x), fl = flagOf(cc);
      return `<a class="tcard" href="${esc(u)}" target="_blank" rel="noopener noreferrer" style="--i:${i}"><span class="tthumb${img ? "" : " noimg"}">${img ? `<img src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-fb="card">` : ""}<span class="tbigflag" aria-hidden="true">${fl}</span><span class="tnum">${i + 1}</span><span class="tflag" title="${esc(CC_NAME[cc] || "")}">${fl} ${esc(CC_NAME[cc] || "")}</span></span>
        <span class="tbody"><span class="tsrc">${x.chain ? `<em class="tchain">${esc(x.chain)}</em> · ` : ""}${esc(x.src || "")}${x.d ? ` · ${when(x.d)}` : ""}${x.tr ? ` · <i>traducido</i>` : ""}</span><b>${esc(x.t)}</b>${idea ? `<small class="tidea"><strong>La idea:</strong> ${esc(idea)}</small>` : ""}<span class="tgo">Ver la nota ${icon("arrow-up-right")}</span></span></a>`; };
    const skel = n => Array.from({ length:n }, () => `<div class="tcard tskel"><span class="tthumb"></span><span class="tbody"><b>&nbsp;</b><small>&nbsp;</small></span></div>`).join("");
    const sec = k => { const [ic, t, d] = TREND_GROUPS[ar][k], g = groups.find(x => x.k === k), items = (g?.items || []).filter(x => safeImg(x.img) && !fueraDeTemporada(x.t + " " + (x.x || ""))).slice(0, 8); // solo con foto y de la temporada
      return `<section class="tsec"><div class="tsec-h"><span class="tsec-ic">${icon(ic)}</span><div><h2>${t}</h2><p>${d}</p></div></div>
        <div class="tgrid">${items.length ? items.map(card).join("") : busy || !c ? skel(4) : `<div class="empty">${icon("wifi-off")} ${esc(c?.err || "Sin novedades por ahora")}.</div>`}</div></section>`; };
    const [k1, k3] = Object.keys(TREND_GROUPS[ar]);
    // Visuales de campañas: posteos y carruseles reales de Instagram de los supermercados de referencia (sin reels), con
    // Pão de Açúcar siempre primero. Cada imagen abre el posteo.
    const accs = Object.entries(st.refs?.accounts || {}).filter(([, a]) => (a.posts || []).length && a.cc !== "PY");
    if (st.vis !== "Todas" && !accs.some(([u]) => u === st.vis)) st.vis = "Todas";
    const selC = st.vis, want = dg ? "Post" : "Carrusel"; // Diseño ve primero las piezas sueltas (afiches, flyers); CM, los carruseles
    const byAcc = accs.map(([u, a]) => ({ u, a, posts:(a.posts || []).filter(x => safeImg(x.img) && !fueraDeTemporada(x.cap || "")).slice()
      .sort((x, y) => (Number(y.type === want) - Number(x.type === want)) || String(y.ts).localeCompare(String(x.ts))) })).filter(x => x.posts.length);
    const pda = byAcc.find(x => x.u === CONFIG.fijoInternacional), rest = byAcc.filter(x => x !== pda);
    let tiles = [];
    if (selC !== "Todas"){ const one = byAcc.find(x => x.u === selC); tiles = one ? one.posts.map(p => ({ ...p, acc:one })) : []; }
    else { tiles = pda ? pda.posts.slice(0, 3).map(p => ({ ...p, acc:pda })) : []; const rr = rest.map(x => x.posts.slice(0, 2).map(p => ({ ...p, acc:x }))); for (let k = 0; k < 2; k++) rr.forEach(l => l[k] && tiles.push(l[k])); }
    tiles = tiles.slice(0, 16);
    // Mientras Instagram no trae posteos: pines de Pinterest (CM) o piezas de campañas y packaging de los medios (Diseño).
    const pinsG = (groups.find(x => x.k === "pins")?.items || []).filter(x => safeImg(x.img) && !fueraDeTemporada(x.t || "") && !PY_RE.test(x.t || ""));
    const press = tiles.length ? [] : (pinsG.length && !dg ? pinsG.slice(0, 18) : (groups.find(x => x.k === "vis")?.items || []).filter(x => safeImg(x.img)).slice(0, 12));
    const pinSec = dg && pinsG.length ? `<section class="tsec"><div class="tsec-h"><span class="tsec-ic">${icon("pin")}</span><div><h2>Afiches y ofertas · lo nuevo en Pinterest</h2><p>Piezas de supermercados y retail: afiches de precios, encartes, key visuals de campañas y fechas comerciales, de los tableros más nuevos. Tocá una para verla en Pinterest.</p></div></div>
      <div class="vgal pingal">${pinsG.slice(0, 24).map((x, i) => `<a class="vimg" href="${esc(safeUrl(x.u))}" target="_blank" rel="noopener noreferrer" style="--i:${i}" title="${esc(x.t || "Ver en Pinterest")}"><img src="${esc(safeImg(x.img))}" alt="" loading="lazy" referrerpolicy="no-referrer" data-fb="card"></a>`).join("")}</div></section>` : "";
    const isPins = !!pinsG.length && !dg;
    const upBtn = opt.puedeActualizar ? `<button type="button" class="btn sm" data-kitrefs ${st.refsBusy ? "disabled" : ""}>${icon("refresh-cw")} ${st.refsBusy ? "Actualizando…" : "Actualizar"}</button>` : "";
    const visSec = `<section class="tsec"><div class="tsec-h"><span class="tsec-ic">${icon("images")}</span><div><h2>Visuales de campañas</h2><p>Posteos y carruseles de Instagram de los supermercados de referencia, con Pão de Açúcar primero. Tocá una imagen para ver el posteo.</p></div>${upBtn}</div>
      ${byAcc.length ? `<div class="vchips">${[["Todas", "Todas"], ...byAcc.map(x => [x.u, `${flagOf(x.a.cc)} ${x.a.name}`])].map(([k, l]) => `<button type="button" class="ichip${selC === k ? " on" : ""}" data-vischain="${esc(k)}">${esc(l)}</button>`).join("")}</div>` : ""}
      ${!tiles.length && press.length ? `<div class="vgal">${press.map((x, i) => `<a class="vimg" href="${esc(safeUrl(x.u))}" target="_blank" rel="noopener noreferrer" style="--i:${i}" title="${esc(x.t)}"><img src="${esc(safeImg(x.img))}" alt="" loading="lazy" referrerpolicy="no-referrer" data-fb="card"><span><b>${isPins ? "Pinterest" : `${flagOf(x.cc || "WW")} ${esc(x.chain || x.src)}`}</b><small>${esc(x.t)}</small></span></a>`).join("")}</div><p class="note" style="margin:8px 0 0">${isPins ? "Afiches, encartes y posteos de diseño de los tableros de Pinterest, los más nuevos primero." : `Piezas de campañas y packaging publicadas en ${esc([...new Set(press.map(x => x.src))].slice(0, 4).join(", "))}.`} Cuando lleguen los posteos de Instagram de los supermercados, se muestran acá.</p>` : ""}
      ${tiles.length ? `<div class="vgal">${tiles.map((x, i) => `<a class="vimg" href="${esc(safeUrl(x.link))}" target="_blank" rel="noopener noreferrer" style="--i:${i}" title="${esc(x.cap || x.acc.a.name)}"><img src="${esc(safeImg(x.img))}" alt="${esc(x.acc.a.name)}" loading="lazy" referrerpolicy="no-referrer" data-fb="card"><span><b>${flagOf(x.acc.a.cc)} ${esc(x.acc.a.name)}</b><small>${esc(x.type)} · ${dm(fechaLocal(x.ts))}</small>${!dg && x.cap ? `<small class="vcap">${esc(x.cap.slice(0, 110))}</small>` : ""}</span></a>`).join("")}</div>`
        : press.length ? "" : `<p class="note" style="margin:0">${st.refs?.updated ? "Todavía no hay posteos para mostrar." : "Los posteos se traen de Instagram una vez por día (con la conexión de Meta)."}${opt.puedeActualizar ? " Tocá “Actualizar” para traerlos ahora." : ""}</p>`}
    </section>`;
    const cx = gcseId(), qs = GQ[ar];
    const gImgSec = `<section class="tsec"><div class="tsec-h"><span class="tsec-ic">${icon("search")}</span><div><h2>Google Imágenes</h2><p>Afiches, flyers, posteos y carruseles de supermercados. Elegí una búsqueda o escribí la tuya${cx ? "" : ": se abre Google Imágenes con lo del último mes"}.</p></div></div>
      <div class="vchips">${qs.map(q => cx ? `<button type="button" class="ichip${st.gq === q ? " on" : ""}" data-gq="${esc(q)}">${esc(q)}</button>` : `<a class="ichip" href="${gOpen(q)}" target="_blank" rel="noopener noreferrer">${esc(q)} ${icon("arrow-up-right")}</a>`).join("")}</div>
      <form class="gqf" data-gqform><input name="q" type="search" placeholder="Ej.: afiche ofertas supermercado" value="${esc(st.gq)}" aria-label="Buscar en Google Imágenes"><button class="btn" type="submit">${icon("search")} Buscar</button></form>
      ${cx ? `<div id="kitGcse" class="gcse-slot"></div>` : ""}</section>`;
    return `<div class="head"><div><h1 class="pmh">${pmIco("sparkles")}Tendencias</h1><p class="sub">${dg ? "Diseño de supermercados: campañas, visuales, punto de venta y packaging." : "Supermercados en redes: campañas, contenidos y fechas comerciales."} En español; se actualiza sola. Tocá una nota para verla completa.</p></div>
      ${opt.puedeActualizar ? `<button type="button" class="btn" data-trendre ${busy ? "disabled" : ""}>${icon("refresh-cw")} ${busy ? "Actualizando…" : "Actualizar"}</button>` : ""}</div>
    ${sec(k1)}
    ${pinSec}
    ${visSec}
    ${gImgSec}
    <section class="tsec"><div class="tsec-h"><span class="tsec-ic">${icon("calendar-heart")}</span><div><h2>Campañas de temporada</h2><p>Las próximas fechas de Paraguay y Latinoamérica, cuándo empezar ${dg ? "a diseñar" : "a preparar el contenido"} e ideas. Tocá Pinterest, Behance o Google para ver flyers y campañas de supermercados.</p></div></div>
      <div class="tgrid sgrid">${seasonsAhead(8).map((s, i) => seasonCard(s, ar, i)).join("")}</div></section>
    ${sec(k3)}
    ${refStrip(ar)}
    ${c?.at ? `<p class="note">Actualizado ${cuando(c.at)}. Solo prensa creativa y de diseño (nada de noticias de negocios), con foto y las más nuevas primero. Fuentes: ${dg ? "Campaigns of the World, The Dieline, BP&O, Packaging of the World, Roastbrief, Propmark y otros" : "Roastbrief, Campaigns of the World, Creativos Online, Propmark, Meio & Mensagem y otros"}. Lo que viene en inglés o portugués se muestra traducido.</p>` : ""}
    <section class="parea"><h2 class="pmh">${pmIco("compass")}Para inspirarte</h2>
      <div class="tlinks">${TREND_LINKS[ar].map(([n, u, d]) => `<a class="tlink" href="${u}" target="_blank" rel="noopener noreferrer"><b>${n} ${icon("arrow-up-right")}</b><small>${d}</small></a>`).join("")}</div></section>`;
  }
  function pintar(){ el.innerHTML = `<div class="kit kit-tend">${html()}</div>`; pintarIconos(); gcseMount(); }

  el.addEventListener("click", e => {
    const v = e.target.closest("[data-vischain]"); if (v){ st.vis = v.dataset.vischain; pintar(); return; }
    if (e.target.closest("[data-trendre]") && !st.busy){ cargar(true); return; }
    if (e.target.closest("[data-kitrefs]")){ refsUp(); return; }
    const g = e.target.closest("[data-gq]"); if (g){ st.gq = g.dataset.gq; pintar(); }
  }, { signal:ac.signal });
  el.addEventListener("submit", e => { const f = e.target.closest("[data-gqform]"); if (!f) return; e.preventDefault();
    const q = (f.q.value || "").trim(); if (!q) return;
    if (gcseId()){ st.gq = q; pintar(); } else window.open(gOpen(q), "_blank", "noopener"); }, { signal:ac.signal });
  imagenesRotas(el, ac.signal);
  if (!st.c || Date.now() - (st.c.at || 0) > TREND_TTL) cargar(false); else pintar();
  refs(false);
  return { recargar:() => cargar(true), destruir:() => { ac.abort(); el.innerHTML = ""; } };
}

// ------------------------------ COMPETENCIA ------------------------------
// Lo que publican en Instagram los supermercados de la competencia: nacional (pestaña del país) e internacional (los de
// referencia del mundo, con Pão de Açúcar siempre primero). Por cadena: qué publicó en el período, cuántos me gusta y comentarios
// juntó y lo que mejor le funcionó. Ranking por tasa de interacción (de cada 100 seguidores, cuántos reaccionaron por publicación),
// así las cadenas chicas no quedan tapadas por las grandes. De otras cuentas Instagram solo muestra me gusta y comentarios.
const RE_THEMES = [["Navidad y fiestas", /navidad|christmas|xmas|natal|noel|kerst|festive|holiday|reyes|ano nuevo|new year|fin de ano/], ["Black Friday", /black ?friday/], ["Cyber Day", /cyber ?(day|monday|lunes|week)|cyberday|\bcyber\b/], ["Ofertas y precios", /oferta|offer|\bdeals?\b|promo|descuento|rebaja|% ?off|\bsale\b|\bprix\b|preco|promocao|ahorr|precio|imbatible/],
  ["Recetas y cocina", /receta|recipe|recette|receita|recept|cocina|cook|chef|menu\b/], ["Producto fresco y calidad", /\bfresh|\bfresc|\bfrais\b|\bvers\b|calidad|quality|productor(es)? local|de origen|organic|organico|\bfrutas?\b|\bverduras?\b/],
  ["Marca propia", /marca propia|own brand|our brand|nuestra marca|exclusiv/], ["Sorteos y concursos", /sorteo|giveaway|concurso|\bwin\b|ganador|\bganar?\b|premio|prize/], ["Comunidad y causas", /donac|donat|solidari|charity|comunidad|community|voluntar/],
  ["Tarjetas y bancos", /tarjeta|\bbancos?\b|\bueno\b|itau|sudameris|\bbnf\b|cuotas|reintegro/], ["Delivery y compra online", /delivery|envio|online|app\b|aplicacion|pedido/]];
const reSum = (L, k) => L.reduce((n, x) => n + (isNum(x[k]) ? x[k] : 0), 0);
const reThemesOf = L => RE_THEMES.map(([l, re]) => [l, L.filter(p => re.test(rclFold(p.cap || ""))).length]).filter(x => x[1]).sort((a, c) => c[1] - a[1]);
function reComp(w, acc, opt = {}){
  const list = Object.entries(acc || {}).map(([k, a]) => {
    const mk = p => ({ ...p, k, acc:a?.name || k, cc:a?.cc, eng:(p.likes || 0) + (p.comments || 0) });
    const every = (a?.posts || []).filter(p => p?.ts).map(mk), posts = every.filter(p => { const d = fechaLocal(p.ts); return d >= w.from && d <= w.to; });
    const avg = every.length ? reSum(every, "eng") / every.length : 0; // su promedio con todo lo guardado (para ver si se destacó)
    const best = [...posts].sort((x, y) => y.eng - x.eng || String(y.ts).localeCompare(String(x.ts)))[0];
    const last = [...every].sort((x, y) => String(y.ts).localeCompare(String(x.ts)))[0]; // lo último que publicó (aunque sea de antes)
    const fol = isNum(a?.fol) && a.fol > 0 ? a.fol : null, ap = posts.length ? reSum(posts, "eng") / posts.length : 0;
    const rt = p => fol ? p.eng / fol * 100 : null; // de cada 100 seguidores, cuántos reaccionaron (me gusta o comentario)
    return { k, name:a?.name || k, u:a?.u || k, cc:a?.cc, fol:a?.fol, err:a?.err, posts, eng:reSum(posts, "eng"), avgPost:ap, rate:fol && posts.length ? ap / fol * 100 : null,
      best:best ? { ...best, avg, rate:rt(best) } : null, last:last ? { ...last, avg, old:true, rate:rt(last) } : null }; })
    .sort((a, c) => c.eng - a.eng || c.posts.length - a.posts.length || a.name.localeCompare(c.name, "es"));
  const all = list.flatMap(x => x.posts), fm = {};
  all.forEach(p => { fm[p.type || "Post"] = (fm[p.type || "Post"] || 0) + 1; });
  const top = list.filter(x => x.best).map(x => x.best).sort((a, c) => c.eng - a.eng || String(c.ts).localeCompare(String(a.ts)));
  // fair: por tasa de interacción (si todas las que publicaron tienen seguidores); si no, por interacción por publicación,
  // y lo mejor de cada una por cuánto superó lo habitual de esa cadena.
  const act = list.filter(x => x.posts.length), byRate = !!opt.fair && act.length > 0 && act.every(x => x.rate !== null);
  if (opt.fair){ const sc = x => byRate ? x.rate : x.avgPost, ps = p => byRate ? p.rate : p.avg > 0 ? p.eng / p.avg : 0;
    list.sort((a, c) => Number(!!c.posts.length) - Number(!!a.posts.length) || sc(c) - sc(a) || a.name.localeCompare(c.name, "es")); top.sort((a, c) => ps(c) - ps(a)); }
  return { list, all, top, byRate, themes:reThemesOf(all), fmts:Object.entries(fm).sort((a, c) => c[1] - a[1]) };
}
// De qué se trata una publicación, en una frase (sale del texto: tema, descuento, sorteo, precios…).
const RE_ABOUT = [[/sorteo|giveaway|concurso|sorteamos|ganador|premio/, "un sorteo"], [/receta|recipe|receita|recette|recept|cocina|preparar|ingredientes/, "una receta"],
  [/black ?friday/, "el Black Friday"], [/cyber ?(day|monday|lunes|week)|cyberday|\bcyber\b/, "el Cyber Day"], [/navidad|christmas|xmas|natal|noel|fiestas|ano nuevo|new year|reyes|pan dulce|panettone/, "las fiestas de fin de año"],
  [/inaugur|apertura|nueva sucursal|nuevo local|abrimos|new store|grand opening/, "la apertura de un local"],
  [/oferta|descuento|promo|rebaja|ahorr|precio|offer|deal|sale\b|promocao|desconto|% off/, "ofertas"], [/tarjeta|\bbancos?\b|\bueno\b|itau|cuotas|reintegro|cashback/, "un beneficio con tarjetas o bancos"],
  [/delivery|envio|\bapp\b|aplicacion|online|pedido|entrega/, "comprar online o por delivery"], [/\bfresc|\bfresh|\bfrutas?\b|\bverduras?\b|\bcarnes?\b|productor|calidad|organic|organico/, "productos frescos"],
  [/marca propia|own brand|exclusiv/, "su marca propia"], [/donac|solidari|comunidad|voluntar|charity|donat/, "una acción solidaria"],
  [/lanzamiento|novedad|nuevo sabor|lancamento|\bnew\b|llego|llegaron/, "algo nuevo"], [/aniversario|cumple|dia de la|dia del|dia de los/, "una fecha especial"]];
function reAbout(p){
  const raw = String(p.cap || ""), f = rclFold(raw), t = RE_ABOUT.filter(([re]) => re.test(f)).map(([, l]) => l).slice(0, 2);
  const kind = { Reel:"Un reel", Video:"Un video", Carrusel:"Un carrusel" }[p.type] || "Una publicación", ex = [];
  const pc = (raw.match(/(\d{1,2})\s?%/) || [])[1]; if (pc) ex.push(`con hasta ${pc} % de descuento`);
  if (t.includes("un sorteo") && /etiquet|tag |menciona|segui/.test(f)) ex.push("para participar piden seguir la cuenta y etiquetar amigos");
  if (/gs\.?\s?\d|₲|r\$\s?\d|\$\s?\d|€\s?\d|£\s?\d/i.test(raw)) ex.push("muestra precios");
  if (!raw.trim()) return `${kind} sin texto (solo la imagen).`;
  return `${kind}${t.length ? " sobre " + t.join(" y ") : " de la marca"}${ex.length ? ", " + ex.join(", ") : ""}.`;
}
const reTimes = r => String(Math.round(r * 10) / 10).replace(".", ",");
const rePct = v => v > 0 && v < .1 ? (v < .005 ? "menos de 0,01 %" : String(Math.round(v * 100) / 100).replace(".", ",") + " %") : (v >= 10 ? String(Math.round(v)) : String(Math.round(v * 10) / 10).replace(".", ",")) + " %";
const cnAvg = L => L.length ? L.reduce((n, p) => n + p.eng, 0) / L.length : 0;
const cnPer = (n, w) => String(Math.round(n * 10) / 10).replace(".", ",") + " " + w;
// Análisis: frases cortas que salen de los números (si no hay datos para algo, esa frase no sale), con ideas para nosotros.
function cnAnalysis(C, w){
  const A = [], I = [], all = C.all, avgAll = cnAvg(all), days = Math.max(1, Math.round((Date.parse(w.to) - Date.parse(w.from > "2001" ? w.from : (all.map(p => fechaLocal(p.ts)).sort()[0] || w.to))) / 864e5) + 1);
  const act = C.list.filter(x => x.posts.length).sort((a, c) => c.posts.length - a.posts.length)[0];
  if (act) A.push(["megaphone", `La más activa fue <b>${esc(act.name)}</b>: ${act.posts.length} publicaciones (${cnPer(act.posts.length / days * 7, "por semana")}).`]);
  const rt = C.list.filter(x => x.posts.length >= 2 && x.rate !== null).sort((a, c) => c.rate - a.rate);
  if (rt.length > 1) A.push(["users", `La que mejor conecta con su gente es <b>${esc(rt[0].name)}</b>: en cada publicación reacciona el <b>${rePct(rt[0].rate)}</b> de sus seguidores (la que menos: ${esc(rt[rt.length - 1].name)}, ${rePct(rt[rt.length - 1].rate)}).`]);
  const eff = C.list.filter(x => x.posts.length >= 2).sort((a, c) => c.avgPost - a.avgPost);
  if (eff[0]) A.push(["trophy", `La que más reacciones junta por publicación es <b>${esc(eff[0].name)}</b>: ${dots(eff[0].avgPost)} me gusta y comentarios en promedio${isNum(eff[0].fol) ? ` (con ${dots(eff[0].fol)} seguidores)` : ""}.`]);
  const byT = {}; all.forEach(p => { (byT[p.type || "Post"] = byT[p.type || "Post"] || []).push(p); });
  const fm = Object.entries(byT).filter(([, L]) => L.length >= 2).map(([t, L]) => [t, cnAvg(L), L.length]).sort((a, c) => c[1] - a[1]);
  if (fm.length > 1 && fm[1][1] > 0){ A.push(["layers", `El formato que mejor les rinde es el <b>${esc(fm[0][0].toLowerCase())}</b>: ${dots(fm[0][1])} de promedio, ${reTimes(fm[0][1] / fm[1][1])} veces lo del ${esc(fm[1][0].toLowerCase())} (${dots(fm[1][1])}).`]);
    I.push(`Probar más ${fm[0][0] === "Carrusel" ? "carruseles" : fm[0][0] === "Reel" ? "reels" : fm[0][0].toLowerCase() + "s"}: es lo que más interacción le da a la competencia.`); }
  const th = RE_THEMES.map(([l, re]) => { const L = all.filter(p => re.test(rclFold(p.cap || ""))); return [l, L.length, cnAvg(L)]; }).filter(x => x[1] >= 2);
  const many = [...th].sort((a, c) => c[1] - a[1]), best = [...th].sort((a, c) => c[2] - a[2]);
  if (many[0]) A.push(["tags", `De lo que más hablaron: ${many.slice(0, 3).map(([l, n]) => `${esc(l.toLowerCase())} (${n})`).join(", ")}.`]);
  if (best[0] && avgAll > 0 && best[0][2] > avgAll * 1.15){ A.push(["sparkles", `Lo que más interacción genera son las publicaciones de <b>${esc(best[0][0].toLowerCase())}</b>: ${dots(best[0][2])} de promedio, ${reTimes(best[0][2] / avgAll)} veces el promedio general.`]);
    I.push(`Las publicaciones de ${best[0][0].toLowerCase()} son las que más mueven a la gente: pensar una nuestra.`); }
  const byD = {}; all.forEach(p => { const k = wdOf(fechaLocal(p.ts)); (byD[k] = byD[k] || []).push(p); });
  const ds = Object.entries(byD).filter(([, L]) => L.length >= 2).map(([k, L]) => [+k, cnAvg(L)]).sort((a, c) => c[1] - a[1]);
  if (ds.length >= 3) A.push(["calendar-days", `El día que más interacción les da es el <b>${WEEKDAYS[ds[0][0]].toLowerCase()}</b> (${dots(ds[0][1])} de promedio); el que menos, el ${WEEKDAYS[ds[ds.length - 1][0]].toLowerCase()}.`]);
  const pr = all.filter(p => /gs\.?\s?\d|₲|\d{1,3}(\.\d{3})+\s?(gs|₲)?|\d{1,2}\s?%|r\$\s?\d|€\s?\d|£\s?\d|\$\s?\d/i.test(String(p.cap || ""))).length;
  if (all.length >= 5) A.push(["badge-percent", `${Math.round(pr / all.length * 100)} % de sus publicaciones muestran precios o descuentos.`]);
  const top = C.top[0]; if (top) I.push(`Mirar la que más se destacó: ${esc(top.acc)} con ${esc(lcFirst(reAbout(top)))}${top.rate !== null && top.rate !== undefined ? ` (reaccionó el ${rePct(top.rate)} de sus seguidores)` : ` (${dots(top.eng)} me gusta y comentarios)`}.`);
  return { A, I };
}
const CN_PERS = [["7", "Últimos 7 días"], ["30", "Últimos 30 días"], ["all", "Todo lo guardado"]];
const CN_VIEWS = [["cad", "store", "Qué hizo cada cadena", "#38bdf8"], ["gal", "images", "Todas las publicaciones", "#fb923c"], ["rank", "list-ordered", "Ranking", "#facc15"], ["an", "lightbulb", "Análisis e ideas", "#a78bfa"]];
const CN_GPER = 12; // publicaciones por página en “Todas las publicaciones”

function montarCompetencia(el, opt = {}){
  const api = opt.api, ac = new AbortController();
  const ui = { per:"30", tab:opt.tab === "int" ? "int" : "py", vw:"cad", gp:0 }, st = { d:null, err:"", cargando:true, up:false };
  async function cargar(force){ const j = await cargarCompetencia(api, force); st.cargando = false; st.d = j?.ok ? j : st.d; st.err = j?.ok ? "" : j?.error || ""; pintar(); }
  async function actualizar(){
    if (st.up) return; st.up = true; pintar();
    const j = await actualizarCompetencia(api, ui.tab === "int" ? "intl" : "local"); st.up = false;
    if (j?.ok){ st.d = comp.data || st.d; st.err = ""; } else st.err = j?.hint || j?.error || "No se pudo actualizar";
    pintar();
  }
  const period = () => { const hoy = hoyISO(); return ui.per === "all" ? { from:"2000-01-01", to:hoy, per:"en lo guardado" } : { from:addDays(hoy, -(+ui.per - 1)), to:hoy, per:`en los últimos ${ui.per} días` }; };
  const cnImg = (p, cls) => safeImg(p.img) ? `<img class="${cls}" src="${esc(safeImg(p.img))}" alt="" loading="lazy" referrerpolicy="no-referrer" data-fb="ph">` : `<span class="${cls} ph">IG</span>`;

  function html(){
    const intl = ui.tab === "int", L = intl ? st.d?.internacional : st.d?.nacional;
    const w = period(), C = reComp(w, L?.accounts || {}, { fair:true }), pin = intl ? C.list.find(x => x.k === CONFIG.fijoInternacional) : null;
    const rows = intl && pin ? [pin, ...C.list.filter(x => x !== pin)] : C.list; // todas, de la que más reacción tuvo a la que menos (las que no publicaron, al final)
    const names = Object.entries(L?.accounts || {}).map(([k, a]) => a?.name || k), nameTxt = names.length > 1 ? names.slice(0, -1).join(", ") + " y " + names[names.length - 1] : names.join("");
    const btn = opt.puedeActualizar ? `<button type="button" class="btn sm" data-cnup ${st.up ? "disabled" : ""}>${icon("refresh-cw")} ${st.up ? "Actualizando…" : "Actualizar"}</button>` : "";
    const head = `<div class="head"><div><h1 class="pmh">${pmIco("store")}Competencia</h1><p class="sub">${intl ? "Supermercados de referencia del mundo (Brasil, España, Estados Unidos, Reino Unido, Francia y otros): lo que publican en Instagram, para inspirarse. Pão de Açúcar va siempre primero." : `Lo que publican en Instagram los supermercados de ${esc(CONFIG.paisNombre)}${names.length ? `: ${esc(nameTxt)}` : ""}.`}${L?.updated ? ` Actualizado ${cuando(L.updated)}.` : ""}</p></div>
      <div class="chips">${viewTabs([["py", esc(CONFIG.paisNombre), "store"], ["int", "Internacional", "globe"]], ui.tab, "data-cntab")}${viewTabs(CN_PERS.map(([k, l]) => [k, l, k === "all" ? "infinity" : "calendar-days"]), ui.per, "data-cnper")}${btn}</div></div>
      ${st.err ? `<p class="note warn">${icon("triangle-alert")} ${esc(st.err)}</p>` : ""}`;
    if (!L?.accounts) return `<div class="cnre">${head}<div class="panel empty">${icon(intl ? "globe" : "store")} ${st.cargando ? "Cargando…" : `Todavía no se leyeron ${intl ? "los supermercados de afuera" : "la competencia"} en Instagram. Se trae sola dos veces por día${opt.puedeActualizar ? "; tocá “Actualizar” para traerla ahora" : ""}.`}</div></div>`;
    const img = cnImg, accName = x => `${intl && x.cc ? flagOf(x.cc) + " " : ""}${esc(x.name || x.acc || x.k)}`, per = w.per;
    const likes = p => `${icon("heart")} ${isNum(p.likes) ? dots(p.likes) : "—"} · ${icon("message-circle")} ${isNum(p.comments) ? dots(p.comments) : "—"}`;
    const cur = CN_VIEWS.some(([k]) => k === ui.vw) ? ui.vw : "cad", an = cnAnalysis(C, w);
    const cnt = { cad:rows.length, gal:C.all.length, rank:rows.length, an:an.A.length + an.I.length };
    const unit = (k, n) => k === "gal" ? (n === 1 ? " publicación" : " publicaciones") : k === "an" ? (n === 1 ? " punto" : " puntos") : (n === 1 ? " cadena" : " cadenas");
    const tiles = `<div class="revws cnvws" role="tablist" aria-label="Qué ver">${CN_VIEWS.map(([k, ic, l, c]) => `<button type="button" role="tab" class="revw${k === cur ? " on" : ""}" data-cnvw="${k}" aria-selected="${k === cur}" style="--kc:${c}"><span class="rekl">${icon(ic)} ${l}</span><b>${cnt[k]}<small>${unit(k, cnt[k])}</small></b></button>`).join("")}</div>`;
    // Qué hizo cada cadena: una tarjeta por cadena con la foto (4:5) de lo que más le funcionó (o lo último que subió).
    let n = 0;
    const card = x => { const isPin = x === pin, b = x.best || x.last, num = isPin ? "★" : String(++n);
      return `<a class="recad${isPin ? " pin" : ""}${b?.link ? "" : " nolink"}" id="cnc-${esc(x.k)}" ${b?.link ? `href="${esc(safeUrl(b.link))}" target="_blank" rel="noopener noreferrer"` : ""} title="${esc(b?.cap || "")}">
        <span class="recadimg">${b ? img(b, "recdimg") : `<span class="recdimg ph">IG</span>`}<span class="rep5n"${isPin ? ` title="Siempre primero"` : ""}>${num}</span>${b && (b.type === "Reel" || b.type === "Video") ? `<span class="rep5f">${icon("circle-play")} ${esc(b.type)}</span>` : ""}</span>
        <span class="recadb"><b class="recacc">${accName(x)}</b><small>${x.u && !intl ? "@" + esc(x.u) : ""}${isNum(x.fol) ? `${x.u && !intl ? " · " : ""}${dots(x.fol)} seguidores` : ""}</small>
          <span class="recadn">${x.posts.length ? `<b>${x.posts.length}</b> ${x.posts.length === 1 ? "publicación" : "publicaciones"} ${per}` : x.err ? `<span class="rewarn">No se encontró en Instagram</span>` : `No publicó ${per}`}</span>
          ${b ? `<span class="recadt"><em>${x.best ? "Lo que más le funcionó" : `Lo último que publicó (${dm(fechaLocal(b.ts))})`}:</em> ${esc(reAbout(b))}</span><small class="recpk">${icon("heart")} ${isNum(b.likes) ? dots(b.likes) : "—"} me gusta · ${icon("message-circle")} ${isNum(b.comments) ? dots(b.comments) : "—"} comentarios</small>` : ""}</span></a>`; };
    const top = [...C.all].sort((a, c) => c.eng - a.eng)[0], act = C.list.filter(x => x.posts.length);
    const sum = act.length ? `<p class="recsum">${icon("sparkles")}<span><b>${C.all.length}</b> ${C.all.length === 1 ? "publicación" : "publicaciones"} de ${act.length} ${act.length === 1 ? "cadena" : "cadenas"} ${per}${top ? ` · la que más gustó: <b>${accName(top)}</b>, ${esc(lcFirst(reAbout(top)).replace(/\.$/, ""))} (${dots(top.likes || 0)} me gusta y ${dots(top.comments || 0)} comentarios)` : ""}.</span></p>` : "";
    const cads = rows.length ? `${sum}<div class="recadg">${rows.map(card).join("")}</div>` : `<div class="empty">Sin cadenas cargadas.</div>`;
    // Todas las publicaciones: con su foto, de la que más reacción tuvo a la que menos (de a 12, con ◀ ▶).
    const folOf = k => C.list.find(x => x.k === k)?.fol, sc = p => C.byRate && folOf(p.k) ? p.eng / folOf(p.k) : p.eng;
    const GL = [...C.all].sort((a, c) => sc(c) - sc(a) || String(c.ts).localeCompare(String(a.ts))), gpages = Math.max(1, Math.ceil(GL.length / CN_GPER)), gp = Math.min(Math.max(0, ui.gp || 0), gpages - 1);
    const gcard = p => `<a class="regcard" ${p.link ? `href="${esc(safeUrl(p.link))}" target="_blank" rel="noopener noreferrer"` : ""} title="${esc(p.cap || "")}">${img(p, "regimg")}${p.type === "Reel" || p.type === "Video" ? `<span class="rep5f">${icon("circle-play")} ${esc(p.type)}</span>` : ""}
      <span class="regb"><span class="rep5m"><b>${accName(p)}</b><small>${esc(p.type || "Post")} · ${dayTxt(fechaLocal(p.ts))}</small></span><span class="regab">${esc(reAbout(p))}</span><small class="recpk">${likes(p)}</small></span></a>`;
    const gal = GL.length ? `<div class="regal">${GL.slice(gp * CN_GPER, gp * CN_GPER + CN_GPER).map(gcard).join("")}</div>${GL.length > CN_GPER ? `<div class="repager"><button type="button" class="btn" data-cngp="${gp - 1}" ${gp === 0 ? "disabled" : ""}>${icon("chevron-left")} Anteriores</button><span>${gp * CN_GPER + 1}–${Math.min(GL.length, gp * CN_GPER + CN_GPER)} de ${GL.length} publicaciones</span><button type="button" class="btn" data-cngp="${gp + 1}" ${gp >= gpages - 1 ? "disabled" : ""}>Siguientes ${icon("chevron-right")}</button></div>` : ""}` : `<div class="empty">Sin publicaciones ${per}.</div>`;
    // Ranking: todas las cadenas, con lo que mejor le funcionó (tocá una para ver su tarjeta).
    let m = 0;
    const rowBest = x => { const b = x.best || x.last; if (!b) return `<span class="note">—</span>`;
      return `<a class="recbest" ${b.link ? `href="${esc(safeUrl(b.link))}" target="_blank" rel="noopener noreferrer"` : ""} title="Abrir en Instagram">${img(b, "recth")}<span>${x.best ? "" : `<em class="reold">Lo último (${dm(fechaLocal(b.ts))}):</em> `}${esc(reAbout(b))}<small class="recpk">${likes(b)}</small></span></a>`; };
    const rank = `<div class="rectabw"><table class="rectab big cntab"><thead><tr><th></th><th>Cadena</th><th>Publicaciones</th><th>Lo que mejor le funcionó</th></tr></thead><tbody>
      ${rows.map(x => `<tr class="${x === pin ? "repinr" : ""}${x.err && !x.posts.length ? " rerr" : ""} recgo" data-cnrow="${esc(x.k)}" role="button" tabindex="0" title="Ver lo que hizo esta cadena"><td>${x === pin ? `<span class="ren" title="Siempre primero">★</span>` : `<span class="ren">${++m}</span>`}</td><td><b>${accName(x)}</b>${x.err && !x.posts.length ? `<small class="rewarn" title="${esc(x.err)}">@${esc(x.u)} · no se encontró en Instagram</small>` : `<small>${x.u && !intl ? "@" + esc(x.u) : ""}${isNum(x.fol) ? `${x.u && !intl ? " · " : ""}${dots(x.fol)} seguidores` : ""}</small>`}</td>
        <td>${x.posts.length}</td><td>${rowBest(x)}</td></tr>`).join("")}</tbody></table></div>
      <p class="note re0">${C.byRate ? "Ordenadas de la que más reacción tuvo a la que menos, en proporción a sus seguidores (así se comparan cadenas grandes y chicas por igual)." : "Ordenadas por me gusta y comentarios por publicación."}${intl ? " Pão de Açúcar siempre primero." : ""} Tocá una cadena para ver su tarjeta.</p>`;
    const anal = `<div class="cngrid1">${an.A.length ? `<ul class="cnlist">${an.A.map(([ic, t]) => `<li>${icon(ic)}<span>${t}</span></li>`).join("")}</ul>` : `<div class="empty">Sin datos suficientes ${per}.</div>`}
      ${an.I.length ? `<h3 class="cnh3">${icon("rocket")} Ideas para nosotros</h3><ul class="cnlist idea">${an.I.map(t => `<li>${icon("arrow-right")}<span>${t}</span></li>`).join("")}</ul>` : ""}
      ${C.themes.length ? `<h3 class="cnh3">${icon("tags")} Temas que más usaron</h3><div class="rechips">${C.themes.slice(0, 8).map(([l, k]) => `<span>${esc(l)} <b>${k}</b></span>`).join("")}</div>` : ""}
      ${C.fmts.length ? `<p class="note" style="margin:10px 0 0">Formatos que más usaron: ${C.fmts.slice(0, 3).map(([f, k]) => `${esc(f)} (${k})`).join(" · ")}.</p>` : ""}</div>`;
    const TT = { cad:["Qué hizo cada cadena", "Cada cadena con lo que más le funcionó, de la que más reacción tuvo a la que menos. Tocá una para verla en Instagram."], gal:["Todas las publicaciones", `Todo lo que publicaron ${per}, con su foto: de lo que más reacción tuvo a lo que menos. Tocá una para verla en Instagram.`],
      rank:["Ranking", "Todas las cadenas, con lo que mejor le funcionó."], an:["Análisis e ideas", `Lo que dicen los números ${per} y qué podemos aprender.`] }[cur];
    const body = { cad:cads, gal, rank, an:anal }[cur];
    return `<div class="cnre">${head}${tiles}<section class="resec"><div class="resh"><span class="reic">${icon(CN_VIEWS.find(v => v[0] === cur)[1])}</span><div><h2>${intl ? "Internacional" : "Competencia nacional"} · ${TT[0]}</h2><p>${TT[1]}</p></div></div>${body}</section></div>`;
  }
  function pintar(){ el.innerHTML = `<div class="kit kit-comp">${html()}</div>`; pintarIconos(); }

  el.addEventListener("click", e => {
    const t = e.target.closest("[data-cntab]"); if (t){ ui.tab = t.dataset.cntab; ui.gp = 0; pintar(); return; }
    const p = e.target.closest("[data-cnper]"); if (p){ ui.per = p.dataset.cnper; ui.gp = 0; pintar(); return; }
    const v = e.target.closest("[data-cnvw]"); if (v){ ui.vw = v.dataset.cnvw; pintar(); return; }
    if (e.target.closest("[data-cnup]")){ actualizar(); return; }
    const g = e.target.closest("[data-cngp]"); if (g && !g.disabled){ ui.gp = Math.max(0, +g.dataset.cngp || 0); pintar(); el.querySelector(".resec")?.scrollIntoView({ behavior:"smooth", block:"start" }); return; }
    const r = e.target.closest("[data-cnrow]"); if (r && !e.target.closest("a")){ ui.vw = "cad"; pintar(); setTimeout(() => { const c = el.querySelector("#cnc-" + CSS.escape(r.dataset.cnrow)); if (c){ c.scrollIntoView({ behavior:"smooth", block:"center" }); c.classList.add("cnflash"); setTimeout(() => c.classList.remove("cnflash"), 1600); } }, 60); }
  }, { signal:ac.signal });
  el.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("tr[data-cnrow]")){ e.preventDefault(); e.target.click(); } }, { signal:ac.signal });
  imagenesRotas(el, ac.signal);
  pintar(); cargar(false);
  return { recargar:() => cargar(true), destruir:() => { ac.abort(); el.innerHTML = ""; } };
}

window.KitTendencias = { montarTendencias, montarCompetencia, CONFIG,
  _test:{ reComp, reAbout, cnAnalysis, trendIdea, fueraDeTemporada, seasonsAhead, rePct } };
})();
````

## `pantalla/estilos.css`

````css
/* Kit Tendencias · estilos de Tendencias y Competencia (los mismos de Retail MKT Hub).
   Todo va dentro de .kit: no cambia nada del resto de la app. Los colores son variables: para usar los de la otra app,
   redefinilas en .kit (por ejemplo .kit{--cyan:#e11d48}). Oscuro por defecto; claro con <div data-tema="claro"> alrededor. */
.kit{
  --bg:#020617; --panel:rgba(15,23,42,.95); --line:rgba(51,65,85,.7); --line-2:#1e293b; --line-3:#334155;
  --ink:#f1f5f9; --muted:#94a3b8; --faint:#64748b; --cyan:#22d3ee; --warn:#fbbf24;
  --rac:#38bdf8; --racs:#7dd3fc; --racbg:rgba(56,189,248,.10); --racln:rgba(56,189,248,.38); --resf:rgba(125,211,252,.05);
  color:var(--ink); font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; font-size:14px; line-height:1.45;
  display:flex; flex-direction:column; gap:28px; min-width:0; box-sizing:border-box;
}
[data-tema="claro"] .kit{
  --bg:#f8fafc; --panel:#ffffff; --line:#e2e8f0; --line-2:#e2e8f0; --line-3:#cbd5e1;
  --ink:#0f172a; --muted:#475569; --faint:#64748b; --cyan:#0891b2; --warn:#b45309;
  --rac:#0284c7; --racs:#0369a1; --racbg:rgba(2,132,199,.08); --racln:rgba(2,132,199,.35); --resf:rgba(2,132,199,.03);
}
.kit *,.kit *::before,.kit *::after{box-sizing:border-box}
.kit svg.lucide,.kit i[data-lucide]{width:16px;height:16px;flex:none;display:inline-block;vertical-align:-3px}
.kit a{color:inherit}
.kit h1,.kit h2,.kit h3{color:var(--ink)}

/* Encabezado, botones y avisos */
.kit .head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px 20px;flex-wrap:wrap}
.kit .pmh{display:flex;align-items:center;gap:10px;margin:0;font-size:26px;line-height:1.2;font-weight:700}
.kit .pmi{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;flex:none;color:var(--cyan);background:color-mix(in srgb,var(--cyan) 12%,transparent);border:1px solid color-mix(in srgb,var(--cyan) 35%,transparent)}
.kit .pmi svg{width:20px;height:20px}
.kit .sub{margin:6px 0 0;color:var(--muted);max-width:860px}
.kit .chips{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.kit .btn{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:10px;border:1px solid var(--line-3);color:var(--ink);font-weight:600;font-size:13.5px;background:var(--panel);white-space:nowrap}
.kit .btn:hover{border-color:var(--cyan)}.kit .btn:focus-visible{outline:2px solid var(--cyan);outline-offset:2px}
.kit .btn[disabled]{opacity:.55;cursor:default}.kit .btn.sm{padding:6px 11px;font-size:12.5px}
.kit .note{color:var(--muted);font-size:13px;margin:0}.kit .note.warn{color:var(--warn);display:flex;gap:6px;align-items:center}
.kit .empty{color:var(--muted);padding:18px;border:1px dashed var(--line-3);border-radius:14px;display:flex;gap:8px;align-items:center;grid-column:1/-1}
.kit .panel{background:var(--panel);border:1px solid var(--line-2);border-radius:14px}
.kit .vtabs{display:inline-flex;flex-wrap:wrap;max-width:100%;gap:2px;padding:3px;border:1px solid var(--line-3);border-radius:12px}
.kit .vtab{all:unset;display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:9px;font-size:13px;color:var(--muted);cursor:pointer;transition:color .15s,background .15s}
.kit .vtab:hover{color:var(--ink)}.kit .vtab.on{background:rgba(148,163,184,.14);color:var(--ink);font-weight:600}.kit .vtab:focus-visible{outline:2px solid var(--cyan);outline-offset:1px}
@keyframes kitIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes kitSk{to{background-position:-200% 0}}

/* ---------- Tendencias ---------- */
.kit .tsec{display:flex;flex-direction:column;gap:14px}.kit .tsec-h{display:flex;gap:12px;align-items:flex-start}.kit .tsec-h > div{flex:1;min-width:0}
.kit .tsec-h h2{margin:0;font-size:20px}.kit .tsec-h p{margin:2px 0 0;color:var(--muted);font-size:13.5px}
.kit .tsec-ic{flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;color:var(--cyan);background:color-mix(in srgb,var(--cyan) 12%,transparent);border:1px solid color-mix(in srgb,var(--cyan) 35%,transparent)}.kit .tsec-ic svg{width:20px;height:20px}
.kit .tgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(260px,100%),1fr));gap:16px}
.kit .tcard{display:flex;flex-direction:column;border-radius:18px;overflow:hidden;border:1px solid var(--line-2);background:var(--panel);color:var(--ink);text-decoration:none;transition:transform .2s,border-color .2s,box-shadow .2s;animation:kitIn .45s both;animation-delay:calc(var(--i,0) * 50ms)}
.kit .tcard:hover,.kit .tcard:focus-visible{transform:translateY(-4px);border-color:color-mix(in srgb,var(--cyan) 55%,transparent);box-shadow:0 16px 36px -16px color-mix(in srgb,var(--cyan) 60%,transparent)}
.kit .tthumb{position:relative;display:grid;place-items:center;aspect-ratio:16/9;background:radial-gradient(circle at 30% 20%,color-mix(in srgb,var(--cyan) 22%,transparent),transparent 65%),var(--line);color:color-mix(in srgb,var(--cyan) 70%,transparent)}
.kit .tthumb img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.kit .tnum{position:absolute;left:12px;top:10px;font-weight:800;font-size:22px;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.6)}
.kit .tbody{display:flex;flex-direction:column;gap:6px;padding:14px 16px 16px;flex:1}.kit .tbody b{font-size:15.5px;line-height:1.35}
.kit .tbody small{color:var(--muted);font-size:13px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.kit .tsrc{font-size:12px;color:var(--cyan);font-weight:600;text-transform:uppercase;letter-spacing:.04em}.kit .tsrc i{font-style:normal;color:var(--faint);text-transform:none}
.kit .tthumb .tbigflag{display:none;font-size:64px;line-height:1;filter:drop-shadow(0 8px 18px rgba(0,0,0,.35))}.kit .tthumb.noimg .tbigflag{display:block}
.kit .tflag{position:absolute;right:10px;bottom:10px;padding:3px 9px;border-radius:999px;background:rgba(10,14,22,.72);color:#fff;font-size:12px;font-weight:600;backdrop-filter:blur(6px)}
.kit .tchain{font-style:normal;color:var(--ink);background:color-mix(in srgb,var(--cyan) 18%,transparent);padding:1px 7px;border-radius:999px;text-transform:none}
.kit .tidea strong{color:var(--ink);font-weight:700}
.kit .tgo{margin-top:auto;padding-top:6px;font-size:13px;color:var(--muted);display:inline-flex;align-items:center;gap:4px}.kit .tgo svg{width:14px;height:14px}
.kit .tskel .tthumb,.kit .tskel b,.kit .tskel small{background:linear-gradient(90deg,var(--line),var(--line-2),var(--line));background-size:200% 100%;animation:kitSk 1.2s infinite linear;border-radius:8px}
.kit .rchips{display:flex;flex-wrap:wrap;gap:8px}
.kit .rchip{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;border:1px solid var(--line-2);color:var(--ink);text-decoration:none;font-size:13.5px;font-weight:600;transition:border-color .15s,transform .15s}
.kit .rchip:hover,.kit .rchip:focus-visible{border-color:var(--cyan);transform:translateY(-2px)}.kit .rflag{font-size:17px;line-height:1}
.kit .rmore{margin-top:10px}.kit .rmore summary{cursor:pointer;color:var(--muted);font-size:13px;margin-bottom:8px}
.kit .tlinks{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(210px,100%),1fr));gap:10px}
.kit .tlink{display:flex;flex-direction:column;gap:4px;padding:12px 14px;border-radius:14px;border:1px solid var(--line-2);color:var(--ink);text-decoration:none}.kit .tlink:hover{border-color:var(--cyan)}
.kit .tlink b{display:inline-flex;align-items:center;gap:4px}.kit .tlink svg{width:14px;height:14px;color:var(--cyan)}.kit .tlink small{color:var(--muted);font-size:12.5px}
.kit .parea{display:flex;flex-direction:column;gap:14px}.kit .parea .pmh{font-size:20px}
.kit .vgal{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(180px,46%),1fr));gap:10px}
.kit .vimg{position:relative;display:block;aspect-ratio:4/5;border-radius:14px;overflow:hidden;background:var(--line);text-decoration:none;animation:kitIn .45s both;animation-delay:calc(var(--i,0) * 30ms)}
.kit .vimg img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .35s}
.kit .pingal{grid-template-columns:repeat(auto-fill,minmax(min(160px,46%),1fr))}.kit .pingal .vimg{aspect-ratio:2/3}.kit .pingal .vimg img{object-position:top}
.kit .vimg span{position:absolute;inset:auto 0 0 0;padding:28px 10px 9px;background:linear-gradient(transparent,rgba(2,6,23,.88));color:#fff;display:flex;flex-direction:column;gap:2px;opacity:0;transition:opacity .2s}
.kit .vimg .vcap{opacity:.85;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.kit .vimg span b{font-size:12.5px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.kit .vimg span small{font-size:11px;opacity:.8}
.kit .vimg:hover img,.kit .vimg:focus-visible img{transform:scale(1.04)}.kit .vimg:hover span,.kit .vimg:focus-visible span{opacity:1}
@media (hover:none){.kit .vimg span{opacity:1}}
.kit .vchips{display:flex;flex-wrap:wrap;gap:4px}
.kit .ichip{all:unset;cursor:pointer;padding:7px 14px;border-radius:999px;font-size:14px;font-weight:600;color:var(--muted);border:1px solid transparent;display:inline-flex;align-items:center;gap:4px}
.kit .ichip:hover{color:var(--ink)}.kit .ichip.on{color:var(--ink);border-color:var(--line-3);background:rgba(148,163,184,.08)}.kit .ichip:focus-visible{outline:2px solid var(--cyan)}
.kit a.ichip{border-color:var(--line-2)}.kit .ichip svg{width:13px;height:13px}
.kit .gqf{display:flex;gap:8px;max-width:620px}
.kit .gqf input{flex:1;min-width:0;padding:9px 12px;border-radius:10px;border:1px solid var(--line-3);background:var(--panel);color:var(--ink);font:inherit}
.kit .gcse-slot{margin-top:4px;min-height:120px;background:#fff;border-radius:14px;padding:6px;color:#111}
.kit .scard{display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:18px;border:1px solid var(--line-2);background:linear-gradient(160deg,color-mix(in srgb,var(--cyan) 7%,transparent),transparent 60%);animation:kitIn .45s both;animation-delay:calc(var(--i,0) * 50ms)}
.kit .shead{display:flex;gap:10px;align-items:center}.kit .shead b{display:block;font-size:16px}.kit .shead small{color:var(--muted);font-size:12.5px}
.kit .sic{flex:none;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;color:var(--cyan);border:1.5px solid color-mix(in srgb,var(--cyan) 55%,transparent)}.kit .sic svg{width:20px;height:20px}
.kit .sgo{align-self:flex-start;display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:700;color:var(--muted);border:1px solid var(--line-3);border-radius:999px;padding:2px 9px}.kit .sgo svg{width:13px;height:13px}
.kit .sgo.now{color:#fde047;border-color:rgba(253,224,71,.5)}[data-tema="claro"] .kit .sgo.now{color:#a16207;border-color:rgba(161,98,7,.5)}
.kit .scard p{margin:0;font-size:13.5px;line-height:1.45}
.kit .slinks{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto}
.kit .slinks a{display:inline-flex;align-items:center;gap:3px;font-size:12.5px;color:var(--cyan);text-decoration:none;border:1px solid color-mix(in srgb,var(--cyan) 35%,transparent);border-radius:999px;padding:3px 10px}
.kit .slinks a:hover{background:color-mix(in srgb,var(--cyan) 12%,transparent)}.kit .slinks svg{width:12px;height:12px}

/* ---------- Competencia ---------- */
.kit .cnre{display:flex;flex-direction:column;gap:16px}
.kit .revws{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.kit .revw{border:1px solid var(--line-2);border-top:3px solid var(--kc);border-radius:12px;padding:12px 16px;background:var(--panel);color:inherit;font:inherit;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:2px}
.kit .revw b{font-size:26px;font-weight:700;line-height:1.1;font-variant-numeric:tabular-nums}.kit .revw:hover{border-color:var(--kc)}
.kit .revw.on{background:color-mix(in srgb,var(--kc) 12%,var(--panel));border-color:var(--kc);box-shadow:0 0 0 1px var(--kc) inset}
.kit .revw b small{font-size:14px;font-weight:600;color:var(--muted);margin-left:2px}
.kit .rekl{display:flex;gap:6px;align-items:center;font-size:12.5px;font-weight:600;color:var(--muted)}.kit .rekl svg{width:16px;height:16px;flex:none;color:var(--kc,var(--rac))}
.kit .resec{border:1px solid var(--line-2);border-radius:14px;padding:22px 26px;background:var(--panel);display:flex;flex-direction:column;gap:14px;min-width:0}
.kit .resh{display:flex;align-items:center;gap:12px}.kit .resh > div{min-width:0;flex:1}.kit .resh h2{margin:0;font-size:16.5px;font-weight:650;line-height:1.25}.kit .resh p{margin:3px 0 0;font-size:12.5px;color:var(--muted);line-height:1.4}
.kit .reic{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;background:rgba(56,189,248,.15);color:var(--racs);flex:none}.kit .reic svg{width:17px;height:17px}
.kit .re0{margin:0}.kit .rewarn{color:#d9b56f}[data-tema="claro"] .kit .rewarn{color:#a16207}
.kit .recsum{margin:0;display:flex;gap:10px;align-items:flex-start;font-size:16px;line-height:1.45;padding:10px 14px;border-radius:12px;background:var(--racbg);border:1px solid var(--racln)}
.kit .recsum svg{width:18px;height:18px;flex:none;color:var(--rac);position:relative;top:3px}.kit .recsum b{color:var(--racs)}
.kit .recadg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.kit .recad{display:flex;gap:16px;border:1px solid var(--line-2);border-radius:14px;padding:12px;text-decoration:none;color:inherit;min-width:0;background:var(--resf);transition:box-shadow .2s,border-color .2s}
.kit .recad:hover,.kit .recad.pin{border-color:var(--racln)}.kit .recad.nolink{cursor:default}.kit .recad.cnflash{box-shadow:0 0 0 3px var(--rac);border-color:var(--rac)}
.kit .recadimg{position:relative;flex:none;width:clamp(120px,9.5vw,170px);align-self:flex-start}
.kit .rep5n{position:absolute;top:8px;left:8px;width:28px;height:28px;border-radius:99px;display:grid;place-items:center;font-weight:800;font-size:13.5px;background:#38bdf8;color:#04202e}
.kit .recad.pin .rep5n{background:#facc15}
.kit .rep5f{position:absolute;bottom:8px;right:8px;display:inline-flex;gap:4px;align-items:center;font-size:11.5px;font-weight:600;padding:3px 8px;border-radius:99px;background:rgba(13,23,38,.82);color:#fff}.kit .rep5f svg{width:13px;height:13px}
.kit .recdimg{width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:10px;display:block;background:#0b1322}
.kit .recdimg.ph,.kit .regimg.ph{display:grid;place-items:center;color:var(--faint);background:var(--line-2);font-weight:700}
.kit .recadb{display:flex;flex-direction:column;gap:6px;min-width:0}.kit .recadb .recacc{font-size:19px;font-weight:700}.kit .recadb > small{font-size:12.5px;color:var(--muted)}
.kit .recadn{font-size:14px;line-height:1.4}.kit .recadn b{color:var(--racs)}
.kit .recadt{font-size:15px;line-height:1.45;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}.kit .recadt em{font-style:normal;font-weight:700;color:var(--racs)}
.kit .recpk{font-size:12.5px;color:var(--muted);display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin-top:auto}.kit .recpk svg{width:12px;height:12px}
.kit .regal{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:14px}
.kit .regcard{position:relative;display:flex;flex-direction:column;border:1px solid var(--line-2);border-radius:14px;overflow:hidden;text-decoration:none;color:inherit;min-width:0;background:var(--resf)}.kit .regcard:hover{border-color:var(--racln)}
.kit .regimg{width:100%;aspect-ratio:4/5;object-fit:cover;display:block;background:#0b1322}
.kit .regcard .rep5f{top:10px;bottom:auto;right:10px}
.kit .regb{padding:12px 13px;display:flex;flex-direction:column;gap:5px;min-width:0;flex:1}
.kit .rep5m{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.kit .regb .rep5m b{font-size:16px}.kit .regb .rep5m small{font-size:12.5px;color:var(--muted)}
.kit .regab{font-size:14px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.kit .regb .recpk{font-size:13px}
.kit .repager{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:4px;flex-wrap:wrap}.kit .repager span{font-size:13.5px;color:var(--muted);font-variant-numeric:tabular-nums}
.kit .rectabw{overflow-x:auto}
.kit .rectab{width:100%;border-collapse:collapse;font-size:16px;font-variant-numeric:tabular-nums}
.kit .rectab th{text-align:right;font-size:12.5px;color:var(--muted);font-weight:600;padding:8px 10px;vertical-align:bottom;line-height:1.25}
.kit .rectab td{text-align:right;padding:10px;border-top:1px solid var(--line-2);vertical-align:middle}
.kit .rectab th:nth-child(-n+2),.kit .rectab td:nth-child(-n+2),.kit .rectab th:last-child,.kit .rectab td:last-child{text-align:left}
.kit .rectab td:nth-child(2) b{display:block;white-space:nowrap;font-weight:600;font-size:18px}.kit .rectab td small{display:block;font-size:13px;color:var(--muted)}
.kit .rectab tr.rerr td{opacity:.75}.kit .rectab tr.repinr td{background:var(--racbg)}.kit .reold{font-style:normal;color:var(--muted)}
.kit .rectab tr.recgo{cursor:pointer}.kit .rectab tr.recgo:hover td{background:var(--racbg)}.kit .rectab tr.recgo:focus-visible{outline:2px solid var(--rac)}
.kit .ren{width:30px;height:30px;border-radius:99px;display:grid;place-items:center;font-size:14px;font-weight:700;background:var(--racbg);color:var(--racs);flex:none}
.kit .recbest{display:flex;gap:10px;align-items:center;text-decoration:none;color:inherit;min-width:220px}
.kit .recth{width:60px;height:75px;border-radius:10px;object-fit:cover;flex:none;background:#0b1322}.kit .recth.ph{display:grid;place-items:center;background:var(--line-2);font-size:10px;color:var(--faint)}
.kit .recbest span{font-size:15px;line-height:1.4;color:var(--muted);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.kit .cngrid1{max-width:900px}
.kit .cnlist{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:9px}.kit .cnlist li{display:flex;gap:9px;align-items:flex-start;font-size:14px;line-height:1.45}
.kit .cnlist li svg{width:17px;height:17px;flex:none;margin-top:2px;color:var(--cyan)}.kit .cnlist.idea li svg{color:#facc15}
.kit .cnh3{display:flex;gap:7px;align-items:center;font-size:14px;margin:14px 0 8px}.kit .cnh3 svg{width:16px;height:16px}
.kit .rechips{display:flex;flex-wrap:wrap;gap:6px}.kit .rechips span{font-size:12px;padding:3px 10px;border-radius:99px;border:1px solid var(--line-2);color:var(--muted);display:inline-flex;gap:6px;align-items:center}.kit .rechips span b{color:var(--racs);font-weight:700}

@media (max-width:1200px){.kit .regal{grid-template-columns:repeat(4,minmax(0,1fr))}.kit .recadg{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:900px){.kit .revws{grid-template-columns:repeat(2,minmax(0,1fr))}.kit .regal{grid-template-columns:repeat(2,minmax(0,1fr))}.kit .recadg{grid-template-columns:1fr}.kit .resec{padding:16px}}
@media (max-width:640px){.kit .pmh{font-size:22px}.kit .tsec-h h2{font-size:18px}.kit .revw b{font-size:22px}.kit .revw{padding:10px 12px}.kit .recadimg{width:112px}.kit .recadb .recacc{font-size:17px}.kit .recadt{font-size:14px}.kit .gqf{flex-wrap:wrap}.kit .gqf .btn{flex:1;justify-content:center}}
@media (prefers-reduced-motion:reduce){.kit *{animation:none!important;transition:none!important}}
````

## `pantalla/demo.html`

````html
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kit Tendencias · demo</title>
<link rel="stylesheet" href="estilos.css">
<style>
  body{margin:0;background:#020617;color:#f1f5f9;font-family:Inter,system-ui,sans-serif}
  body.claro{background:#f8fafc;color:#0f172a}
  .demo-bar{position:sticky;top:0;z-index:5;display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:12px 16px;background:rgba(2,6,23,.92);border-bottom:1px solid #1e293b}
  body.claro .demo-bar{background:rgba(248,250,252,.95);border-color:#e2e8f0}
  .demo-bar button{font:inherit;font-size:13px;padding:7px 12px;border-radius:9px;border:1px solid #334155;background:transparent;color:inherit;cursor:pointer}
  .demo-bar button[aria-pressed="true"]{background:#0e7490;border-color:#0e7490;color:#fff}
  main{max-width:1400px;margin:0 auto;padding:24px 16px 60px}
</style>
</head>
<body>
<div class="demo-bar">
  <b style="margin-right:8px">Demo con datos de ejemplo</b>
  <button type="button" data-ver="dg" aria-pressed="true">Tendencias · Diseño</button>
  <button type="button" data-ver="cm" aria-pressed="false">Tendencias · CM</button>
  <button type="button" data-ver="comp" aria-pressed="false">Competencia</button>
  <button type="button" data-tema>Tema claro / oscuro</button>
</div>
<main id="pantalla"></main>
<script src="datos-ejemplo.js"></script>
<script src="kit-ui.js"></script>
<script>
  const el = document.getElementById("pantalla");
  let actual = null;
  function ver(v){
    actual?.destruir();
    document.querySelectorAll("[data-ver]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.ver === v)));
    actual = v === "comp" ? KitTendencias.montarCompetencia(el, { api:apiEjemplo, puedeActualizar:true })
      : KitTendencias.montarTendencias(el, { api:apiEjemplo, area:v, puedeActualizar:true });
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-ver]"); if (b) ver(b.dataset.ver);
    if (e.target.closest("[data-tema]")){ const c = document.body.classList.toggle("claro"); el.dataset.tema = c ? "claro" : ""; }
  });
  try { localStorage.removeItem("kit-tend-dg"); localStorage.removeItem("kit-tend-cm"); } catch {}
  ver(new URLSearchParams(location.search).get("ver") || "dg");
</script>
</body>
</html>
````

## `pantalla/datos-ejemplo.js`

````js
/* Kit Tendencias · datos de ejemplo para la demo (demo.html). Imitan lo que devuelve la función "kit-tendencias",
   con imágenes dibujadas acá mismo (no hacen falta internet ni Meta). En la app de verdad esto no se usa. */
(function(){
const COL = ["#0ea5e9","#f97316","#22c55e","#e11d48","#a855f7","#eab308","#14b8a6","#6366f1","#ef4444","#84cc16","#ec4899","#06b6d4"];
// Imagen de ejemplo: un rectángulo de color con un texto (SVG en data URI).
const pic = (txt, i, w = 800, h = 1000) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${COL[i % COL.length]}"/><stop offset="1" stop-color="#0f172a"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><text x="50%" y="50%" fill="#fff" font-family="Arial" font-weight="700" font-size="${Math.round(w / 11)}" text-anchor="middle" dominant-baseline="middle">${txt}</text></svg>`);
const daysAgo = (n, h = 12) => { const d = new Date(Date.now() - n * 864e5); d.setUTCHours(h, 0, 0, 0); return d.toISOString(); };
const nota = (k, i, t, x, src, cc, chain, lang = "es") => ({ t, u:`https://ejemplo.com/${k}/${i}`, x, img:pic(chain || src, i, 1280, 720), d:daysAgo(i * 2 + 1), src, lang, chain, cc, ...(lang !== "es" ? { tr:true } : {}) });
const groups = [
  { k:"super", items:[
    nota("super", 0, "Pão de Açúcar lanza su campaña de Navidad con ilustraciones hechas a mano", "La campaña recorre la mesa navideña con piezas gráficas en tonos dorados.", "Propmark", "BR", "Pão de Açúcar", "pt"),
    nota("super", 1, "Waitrose presenta su nuevo packaging de marca propia para las fiestas", "Etiquetas minimalistas con un solo color por categoría.", "The Dieline", "GB", "Waitrose", "en"),
    nota("super", 2, "OXXO renueva su cartelería de verano con colores saturados", "Afiches con tipografía gruesa y precios gigantes.", "Roastbrief", "MX", "OXXO"),
    nota("super", 3, "Mercadona estrena campaña de producto fresco en vía pública", "", "Creativos Online", "ES", "Mercadona"),
    nota("super", 4, "Albert Heijn rediseña su identidad visual", "Nuevo logo, nueva tipografía y una paleta más cálida.", "BP&O", "NL", "Albert Heijn", "en"),
    nota("super", 5, "Whole Foods lanza edición limitada de bolsas navideñas", "", "Campaigns of the World", "US", "Whole Foods", "en"),
  ]},
  { k:"insp", items:[
    nota("insp", 6, "Un supermercado concepto en Tokio con góndolas de madera", "La señalética usa íconos simples y mucho espacio en blanco.", "Retail Design Blog", "WW", "", "en"),
    nota("insp", 7, "Monoprix y su marca propia con frases divertidas en los envases", "", "The Dieline", "FR", "Monoprix", "en"),
    nota("insp", 8, "St. Marche estrena tienda con cartelería escrita a mano", "", "Promoview", "BR", "St. Marche", "pt"),
    nota("insp", 9, "Packaging de verano para helados de marca propia", "Colores pastel y fotos de fruta.", "Packaging of the World", "WW", "", "en"),
  ]},
  { k:"vis", items:[0, 1, 2, 3].map(i => nota("vis", 10 + i, "Pieza de campaña " + (i + 1), "", "Campaigns of the World", "WW", "", "en")) },
  { k:"pins", items:Array.from({ length:12 }, (_, i) => ({ t:"Afiche de ofertas " + (i + 1), u:"https://www.pinterest.com/pin/" + (1000 + i), x:"", img:pic("Pin " + (i + 1), i + 3, 600, 900), d:daysAgo(i), src:"Pinterest", lang:"es", chain:"", cc:"WW" })) },
];
const CAPS = ["¡Ofertas de Navidad! Hasta 30% de descuento en pan dulce y sidras 🎄", "Receta fácil: ensalada de verano con frutas frescas de estación 🍓", "SORTEO 🎁 Seguinos y etiquetá a 2 amigos para ganar una canasta navideña",
  "Llegaron los productos de nuestra marca propia, calidad de siempre", "Black Friday: precios imbatibles en toda la tienda", "Nuevo local en el centro: te esperamos con ofertas de apertura",
  "Delivery gratis en tu primera compra online desde la app", "Menú navideño: cómo preparar el clericó perfecto", "Pagá con tarjeta y llevá 12 cuotas sin intereses", ""];
const posts = (seed, n, fol, tipos) => Array.from({ length:n }, (_, i) => { const j = seed + i, likes = Math.round(fol * (0.004 + ((j * 37) % 23) / 1000)), type = tipos[j % tipos.length];
  return { img:pic(type, j, 800, 1000), link:"https://www.instagram.com/p/EJEMPLO" + j + "/", ts:daysAgo(i * 3 + (seed % 3), 13 + (j % 6)), type, cap:CAPS[j % CAPS.length], likes, comments:Math.round(likes / 18) }; });
const internacional = { updated:daysAgo(0, 9), accounts:{
  paodeacucar:{ name:"Pão de Açúcar", u:"paodeacucar", cc:"BR", fol:1500000, err:null, posts:posts(1, 6, 1500000, ["Post", "Carrusel"]) },
  waitrose:{ name:"Waitrose", u:"waitrose", cc:"GB", fol:420000, err:null, posts:posts(7, 5, 420000, ["Carrusel", "Post"]) },
  mercadona:{ name:"Mercadona", u:"mercadona", cc:"ES", fol:900000, err:null, posts:posts(13, 5, 900000, ["Post"]) },
  traderjoes:{ name:"Trader Joe's", u:"traderjoes", cc:"US", fol:2400000, err:null, posts:posts(19, 4, 2400000, ["Post", "Carrusel"]) },
  monoprix:{ name:"Monoprix", u:"monoprix", cc:"FR", fol:310000, err:null, posts:posts(25, 4, 310000, ["Carrusel"]) },
  jumbochile:{ name:"Jumbo", u:"jumbochile", cc:"CL", fol:null, err:"Instagram tardó demasiado", posts:[] },
}};
const nacional = { updated:daysAgo(0, 15), accounts:{
  casarica:{ name:"Casa Rica", u:"casaricapy", fol:120000, err:null, posts:posts(31, 9, 120000, ["Post", "Reel", "Carrusel"]) },
  real:{ name:"Real", u:"cadenareal", fol:85000, err:null, posts:posts(41, 7, 85000, ["Reel", "Post"]) },
  luisito:{ name:"Luisito", u:"hipermercadosluisitopy", fol:310000, err:null, posts:posts(51, 10, 310000, ["Post", "Reel"]) },
  pueblo:{ name:"Pueblo", u:"hiperpueblo", fol:60000, err:null, posts:posts(61, 6, 60000, ["Carrusel", "Post"]) },
  arete:{ name:"Areté", u:"aretesupermercados", fol:45000, err:null, posts:posts(71, 5, 45000, ["Post"]) },
  kingo:{ name:"Kingo", u:"kingosupermercados", fol:null, err:"No se encontró la cuenta", posts:[] },
}};
window.KIT_EJEMPLO = { groups, internacional, nacional };
// api de ejemplo: responde como la función del servidor, con una pequeña espera.
window.apiEjemplo = body => new Promise(res => setTimeout(() => {
  if (body.accion === "tendencias") res({ ok:true, groups, at:Date.now() - 40 * 60e3 });
  else if (body.accion === "competencia") res({ ok:true, internacional, nacional });
  else if (body.accion === "competencia_actualizar") res({ ok:true, summary:{} });
  else res({ ok:false, error:"Acción desconocida" });
}, 250));
})();
````
