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
