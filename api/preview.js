// Vista previa de los links de redes que se pegan en el Chat: imagen chica, título y texto.
//   /api/preview?url=https://www.instagram.com/p/...   (con la sesión de la persona: cualquiera del equipo)
// Solo redes sociales conocidas (Instagram, Facebook, TikTok, YouTube); el resto se muestra como link simple en la app.
//   /api/preview?img=https://scontent-….cdninstagram.com/…[&w=640]  (v529: una foto de Instagram por la app, para las TV; v543: achicada; ver igImage)
//   /api/preview?tvlog=…  (v547: el aviso de un televisor, ver tvLog)
const { memberUser } = require("./_lib/meta");

const NETS = [
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)(facebook\.com|fb\.watch|fb\.com)$/, "Facebook"],
  [/(^|\.)tiktok\.com$/, "TikTok"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube"],
];
const netOf = host => (NETS.find(([re]) => re.test(host)) || [])[1] || null;
const dec = s => String(s || "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#039;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d));
const cut = (s, n) => { const a = Array.from(dec(s).replace(/\s+/g, " ").trim()); return a.length > n ? a.slice(0, n - 1).join("") + "…" : a.join(""); };
const meta = (html, prop) => { const m = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*>`, "i")); const c = m && m[0].match(/content=["']([^"']*)["']/i); return c ? c[1] : ""; };

// v529 · /api/preview?img=<foto de Instagram>: la misma foto, pero servida desde la app. Para las redes que no dejan bajar las fotos
// de Instagram (o las bajan muy lento), como la de los televisores de la oficina: la app la pide acá solo si la foto no carga directo.
// Sin sesión (una <img> no la manda), pero solo fotos de Instagram o Facebook (cdninstagram.com, fbcdn.net), sin seguir redirecciones
// y solo JPG, PNG, WebP, GIF o AVIF (nunca SVG ni otra cosa); el CDN de Vercel la guarda un día, así cada foto se baja una sola vez.
const IMG_HOST = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.(cdninstagram\.com|fbcdn\.net)$/i;
const IMG_TYPE = /^image\/(jpeg|png|webp|gif|avif)$/i;
const IMG_MAX = 4e6; // Vercel no devuelve respuestas de más de 4,5 MB
// v543 · &w=320|480|640|800: la foto achicada a ese ancho (JPEG). Para los televisores: Instagram la da en 1080×1350 y cada una ocupa
// ~6 MB de memoria al mostrarse; con muchas pantallas seguidas el navegador del televisor se quedaba sin memoria y se cerraba.
// Achicada a 640 ocupa ~2 MB (y pesa ~4 veces menos). Si no se puede achicar, va la original.
const IMG_W = [320, 480, 640, 800];
let sharpLib;
const sharpOf = () => { if (sharpLib === undefined){ try { sharpLib = require("sharp"); } catch (e) { sharpLib = null; console.error("[preview] sin sharp: " + e.message); } } return sharpLib; };
async function shrink(buf, w){
  const sharp = sharpOf(); if (!sharp) return null;
  try { return await sharp(buf, { failOn: "none", limitInputPixels: 40e6, animated: false }).rotate().resize({ width: w, withoutEnlargement: true }).flatten({ background: "#000000" }).jpeg({ quality: 74, mozjpeg: true }).toBuffer(); }
  catch (e){ console.error("[preview] no se pudo achicar: " + e.message); return null; }
}
async function igImage(req, res){
  let u; try { u = new URL(String(req.query.img || "")); } catch { return res.status(400).end(); }
  if (u.protocol !== "https:" || u.port || u.username || u.password || !IMG_HOST.test(u.hostname)) return res.status(400).end();
  try {
    const r = await fetch(u.href, { redirect: "error", headers: { "User-Agent": "Mozilla/5.0", "Accept": "image/jpeg,image/png,image/webp,image/*;q=0.8" }, signal: AbortSignal.timeout(8000) });
    const ct = String(r.headers.get("content-type") || "").split(";")[0].trim();
    if (!r.ok || !IMG_TYPE.test(ct)) return res.status(r.status === 403 || r.status === 404 || r.status === 410 ? 404 : 502).setHeader("Cache-Control", "no-store").end();
    const w = IMG_W.includes(+req.query.w) ? +req.query.w : 0, inMax = w ? 3 * IMG_MAX : IMG_MAX; // la que se achica puede ser más grande
    if (+r.headers.get("content-length") > inMax) return res.status(413).setHeader("Cache-Control", "no-store").end();
    let buf = Buffer.from(await r.arrayBuffer()), type = ct.toLowerCase();
    if (buf.length > inMax) return res.status(413).setHeader("Cache-Control", "no-store").end();
    if (w){ const small = await shrink(buf, w); if (small){ buf = small; type = "image/jpeg"; } }
    if (buf.length > IMG_MAX) return res.status(413).setHeader("Cache-Control", "no-store").end();
    res.setHeader("Content-Type", type);
    res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=86400");
    return res.status(200).send(buf);
  } catch (e){
    return res.status(502).setHeader("Cache-Control", "no-store").end();
  }
}

async function getJson(u){ const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(6000) }); return r.ok ? r.json() : null; }

// v547 · Aviso de un televisor (por unos días, para ver por qué el de la oficina se reinicia): una línea de texto que queda en
// los registros de Vercel (qué pantalla, cuánta memoria, cuántas fotos). No guarda nada ni contesta nada.
function tvLog(req, res){
  const s = String(req.query.tvlog || "").replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, 900);
  if (s) console.log("[tv] " + s);
  res.setHeader("Cache-Control", "no-store"); return res.status(204).end();
}
module.exports = async (req, res) => {
  if (req.query.tvlog !== undefined) return tvLog(req, res); // v547
  if (req.query.img) return igImage(req, res); // v529: la foto de Instagram por la app (ver arriba)
  if (!(await memberUser(req))) return res.status(401).json({ ok: false, error: "No autorizado" });
  let u; try { u = new URL(String(req.query.url || "")); } catch { return res.status(400).json({ ok: false, error: "Link inválido" }); }
  if (!/^https?:$/.test(u.protocol)) return res.status(400).json({ ok: false, error: "Link inválido" });
  const net = netOf(u.hostname.toLowerCase());
  if (!net) return res.status(200).json({ ok: true, net: null });
  try {
    let out = { net, title: "", text: "", img: "" };
    if (net === "TikTok" || net === "YouTube"){
      const j = await getJson(net === "TikTok" ? `https://www.tiktok.com/oembed?url=${encodeURIComponent(u.href)}` : `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(u.href)}`);
      if (j) out = { net, title: cut(j.author_name ? `${j.author_name}` : "", 80), text: cut(j.title || "", 160), img: j.thumbnail_url || "" };
    } else {
      // Instagram y Facebook muestran sus datos públicos (og:) al lector de vistas previas.
      const r = await fetch(u.href, { headers: { "User-Agent": "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)", "Accept-Language": "es" }, redirect: "follow", signal: AbortSignal.timeout(6000) });
      const html = r.ok ? (await r.text()).slice(0, 400000) : "";
      out = { net, title: cut(meta(html, "og:title"), 90), text: cut(meta(html, "og:description"), 170), img: dec(meta(html, "og:image")) };
    }
    if (!/^https:\/\//.test(out.img)) out.img = "";
    res.setHeader("Cache-Control", "private, max-age=86400");
    return res.status(200).json({ ok: true, ...out });
  } catch (e){
    return res.status(200).json({ ok: true, net, title: "", text: "", img: "" }); // sin vista previa: queda el link
  }
};
