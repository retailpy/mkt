// Tendencias y competencia para otra app (solo lectura). Guía para quien la usa: docs/CONECTAR-TENDENCIAS.md
//   GET /api/referentes?set=export&dias=7|30   con   Authorization: Bearer EXPORT_KEY   (variable de Vercel)
// Va dentro de referentes.js porque el plan de Vercel admite 12 funciones y ya están todas. No llama a Meta: lee lo guardado
// (s:META_REFS y cache:trends:*) con la RPC read_export, que solo devuelve eso. Sin EXPORT_KEY en Vercel, está cerrado.
const crypto = require("crypto");
const { today } = require("./meta");

// Las tres piezas que siguen son iguales a las de index.html (RE_THEMES, RE_ABOUT, reAbout): si cambian allá, cambiarlas acá.
const rclFold = t => String(t || "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
const RE_THEMES = [["Navidad y fiestas", /navidad|christmas|xmas|natal|noel|kerst|festive|holiday|reyes|ano nuevo|new year|fin de ano/], ["Black Friday", /black ?friday/], ["Cyber Day", /cyber ?(day|monday|lunes|week)|cyberday|\bcyber\b/], ["Ofertas y precios", /oferta|offer|\bdeals?\b|promo|descuento|rebaja|% ?off|\bsale\b|\bprix\b|preco|promocao|ahorr|precio|imbatible/],
  ["Recetas y cocina", /receta|recipe|recette|receita|recept|cocina|cook|chef|menu\b/], ["Producto fresco y calidad", /\bfresh|\bfresc|\bfrais\b|\bvers\b|calidad|quality|productor(es)? local|de origen|organic|organico|\bfrutas?\b|\bverduras?\b/],
  ["Marca propia", /marca propia|own brand|our brand|nuestra marca|exclusiv/], ["Sorteos y concursos", /sorteo|giveaway|concurso|\bwin\b|ganador|\bganar?\b|premio|prize/], ["Comunidad y causas", /donac|donat|solidari|charity|comunidad|community|voluntar/],
  ["Tarjetas y bancos", /tarjeta|\bbancos?\b|\bueno\b|itau|sudameris|\bbnf\b|cuotas|reintegro/], ["Delivery y compra online", /delivery|envio|online|app\b|aplicacion|pedido/]];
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

const PRECIO = /gs\.?\s?\d|₲|\d{1,3}(\.\d{3})+\s?(gs|₲)?|\d{1,2}\s?%|r\$\s?\d|€\s?\d|£\s?\d|\$\s?\d/i;
const DIAS_SEM = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const num = v => typeof v === "number" && isFinite(v) ? v : null;
const https = u => /^https:\/\//.test(String(u || "")) ? u : null;
const pyDate = ts => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Asuncion" }).format(new Date(ts));
const red = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
const coma = n => String(red(n)).replace(".", ",");
const puntos = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const eng = p => (p.me_gusta || 0) + (p.comentarios || 0);
const prom = L => L.length ? L.reduce((n, p) => n + eng(p), 0) / L.length : 0;

// La clave se compara por su hash, en tiempo constante.
function claveOk(req){
  const key = process.env.EXPORT_KEY || "", tok = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (key.length < 24 || !tok) return false;
  const h = s => crypto.createHash("sha256").update(s).digest();
  return crypto.timingSafeEqual(h(key), h(tok));
}

function cadenas(accounts, w, pais){
  return Object.entries(accounts || {}).map(([id, a]) => {
    const pubs = (a?.posts || []).filter(p => p?.ts && !isNaN(Date.parse(p.ts))).filter(p => { const d = pyDate(p.ts); return d >= w.desde && d <= w.hasta; })
      .map(p => ({ fecha: p.ts, tipo: p.type || "Post", texto: String(p.cap || ""), resumen: reAbout(p), imagen: https(p.img), link: https(p.link), me_gusta: num(p.likes), comentarios: num(p.comments) }))
      .sort((x, y) => Date.parse(y.fecha) - Date.parse(x.fecha));
    const fol = num(a?.fol), pm = pubs.length ? prom(pubs) : null;
    return { id, nombre: a?.name || id, instagram: a?.u || id, pais: a?.cc || pais, seguidores: fol, cantidad: pubs.length,
      interaccion_promedio: pm === null ? null : red(pm), tasa: pm !== null && fol > 0 ? red(pm / fol * 100, 3) : null,
      error: a?.err ? "Instagram no dejó leer esta cuenta" : null, publicaciones: pubs };
  }).sort((x, y) => (y.tasa ?? -1) - (x.tasa ?? -1) || x.nombre.localeCompare(y.nombre, "es"));
}

// Los mismos cálculos que Competencia → Análisis e ideas (cnAnalysis en index.html), con números además de frases.
function estrategias(list, dias){
  const all = list.flatMap(c => c.publicaciones), A = [], I = [], general = prom(all);
  const grupo = f => { const m = new Map(); all.forEach(p => { const k = f(p); if (!m.has(k)) m.set(k, []); m.get(k).push(p); }); return [...m]; };
  const fila = ([nombre, L]) => ({ nombre, publicaciones: L.length, interaccion_promedio: red(prom(L)) });
  const temas = RE_THEMES.map(([l, re]) => [l, all.filter(p => re.test(rclFold(p.texto)))]).filter(x => x[1].length).map(fila).sort((a, b) => b.publicaciones - a.publicaciones);
  const porProm = (a, b) => b.interaccion_promedio - a.interaccion_promedio;
  const formatos = grupo(p => p.tipo).map(fila).sort(porProm);
  const porDia = grupo(p => DIAS_SEM[new Date(pyDate(p.fecha) + "T12:00:00Z").getUTCDay()]).map(fila).sort(porProm);
  const pct = all.length ? Math.round(all.filter(p => PRECIO.test(p.texto)).length / all.length * 100) : null;
  const act = [...list].filter(c => c.cantidad).sort((a, b) => b.cantidad - a.cantidad)[0];
  if (act) A.push(`La más activa fue ${act.nombre}: ${act.cantidad} publicaciones (${coma(act.cantidad / dias * 7)} por semana).`);
  const rt = list.filter(c => c.cantidad >= 2 && c.tasa !== null); // ya vienen ordenadas por tasa
  if (rt.length > 1) A.push(`La que mejor conecta con su gente es ${rt[0].nombre}: en cada publicación reacciona el ${String(red(rt[0].tasa, 2)).replace(".", ",")} % de sus seguidores.`);
  const f = formatos.filter(x => x.publicaciones >= 2);
  if (f.length > 1 && f[1].interaccion_promedio > 0){
    A.push(`El formato que mejor les rinde es el ${f[0].nombre.toLowerCase()}: ${puntos(f[0].interaccion_promedio)} me gusta y comentarios de promedio, ${coma(f[0].interaccion_promedio / f[1].interaccion_promedio)} veces lo del ${f[1].nombre.toLowerCase()}.`);
    I.push(`Probar más ${f[0].nombre === "Carrusel" ? "carruseles" : f[0].nombre.toLowerCase() + "s"}: es lo que más interacción le da a la competencia.`);
  }
  const t = temas.filter(x => x.publicaciones >= 2), mejor = [...t].sort(porProm)[0];
  if (t[0]) A.push(`De lo que más hablaron: ${t.slice(0, 3).map(x => `${x.nombre.toLowerCase()} (${x.publicaciones})`).join(", ")}.`);
  if (mejor && general > 0 && mejor.interaccion_promedio > general * 1.15){
    A.push(`Lo que más interacción genera son las publicaciones de ${mejor.nombre.toLowerCase()}: ${coma(mejor.interaccion_promedio / general)} veces el promedio general.`);
    I.push(`Las publicaciones de ${mejor.nombre.toLowerCase()} son las que más mueven a la gente: pensar una nuestra.`);
  }
  const d = porDia.filter(x => x.publicaciones >= 2);
  if (d.length >= 3) A.push(`El día que más interacción les da es el ${d[0].nombre.toLowerCase()}; el que menos, el ${d[d.length - 1].nombre.toLowerCase()}.`);
  if (all.length >= 5) A.push(`${pct} % de sus publicaciones muestran precios o descuentos.`);
  return { temas, formatos, dias: porDia, porcentaje_con_precio: pct, analisis: A, ideas: I };
}

const GRUPOS = { super: "supermercados", redes: "redes", insp: "inspiracion", vis: "visuales" }; // los pines de Pinterest no van
function notas(caches){
  const vistos = new Set(), out = [];
  for (const c of caches) for (const g of c?.groups || []) if (GRUPOS[g.k]) for (const i of g.items || []){
    if (!i?.t || !https(i.u) || vistos.has(i.u)) continue;
    vistos.add(i.u);
    out.push({ grupo: GRUPOS[g.k], titulo: i.t, resumen: i.x || "", cadena: i.chain || "", pais: i.cc || "WW", medio: i.src || "", fecha: i.d || null, imagen: https(i.img), link: i.u });
  }
  return out.sort((a, b) => String(b.fecha || "").localeCompare(String(a.fecha || "")));
}

function armarExport(raw, dias, hasta = today().date){
  const w = { desde: new Date(Date.parse(hasta + "T12:00:00Z") - (dias - 1) * 864e5).toISOString().slice(0, 10), hasta, dias };
  const refs = raw?.refs || {}, nac = cadenas(refs.local?.accounts, w, "PY"), int = cadenas(refs.accounts, w, "WW");
  const at = Math.max(0, ...[raw?.cm?.at, raw?.dg?.at].map(Number).filter(isFinite));
  return { ok: true, version: 1, periodo: w,
    nacional: { actualizado: refs.local?.updated || null, cadenas: nac },
    internacional: { actualizado: refs.updated || null, cadenas: int },
    estrategias: { nacional: estrategias(nac, dias), internacional: estrategias(int, dias) },
    tendencias: { actualizado: at ? new Date(at).toISOString() : null, notas: notas([raw?.cm, raw?.dg]) } };
}

async function leer(){
  const url = process.env.SUPABASE_URL, apikey = process.env.SUPABASE_KEY, secret = process.env.INGEST_KEY;
  if (!url || !apikey || !secret) throw new Error("Faltan variables de Supabase en Vercel");
  const r = await fetch(`${url}/rest/v1/rpc/read_export`, { method: "POST", signal: AbortSignal.timeout(12000),
    headers: { apikey, Authorization: `Bearer ${apikey}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_secret: secret }) });
  if (!r.ok) throw new Error(`Supabase: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

async function exportar(req, res){
  res.setHeader("Cache-Control", "private, no-store");
  if (!claveOk(req)) return res.status(401).json({ ok: false, error: "Clave incorrecta o faltante" });
  if (req.method !== "GET") return res.status(405).json({ ok: false, error: "Solo lectura: usar GET" });
  const dias = req.query.dias === undefined ? 30 : Number(req.query.dias);
  if (dias !== 7 && dias !== 30) return res.status(400).json({ ok: false, error: "dias tiene que ser 7 o 30" });
  try { return res.status(200).json(armarExport(await leer(), dias)); }
  catch (e){ console.error(`[export] ERROR: ${e.message}`); return res.status(500).json({ ok: false, error: "No se pudieron leer los datos" }); } // el motivo queda solo en el registro
}
module.exports = { exportar, armarExport };
