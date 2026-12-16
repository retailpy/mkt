// v466 · Facturas de Administración de Marketing: lee la factura adjunta (PDF o foto) con Claude y devuelve sus datos ordenados
// (proveedor, RUC, timbrado, número, fecha, condición, cada ítem con cantidad, precio e IVA, subtotales y total), para que la app
// complete el formulario y arme el detalle de costos. La clave de Claude queda en el servidor (ANTHROPIC_API_KEY en Vercel).
// v467: no es una función aparte (el plan de Vercel admite 12 y ya estaban todas): la atiende /api/agente con action:"factura".
//   POST /api/agente { action:"factura", files:[{ type:"application/pdf"|"image/jpeg"|…, data:"<base64>" }], name? }
//   (sesión de Admin total, Admin o Administración) → { ok:true, data:{…}, model }  o  { ok:false, error:"…", code? }
const Anthropic = require("@anthropic-ai/sdk").default;

const MODEL = "claude-opus-5-5";
const ROLES = ["Admin total", "Admin", "Administración"];
const TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_B64 = 4.2 * 1024 * 1024; // el pedido entero tiene que entrar en el límite de Vercel (4,5 MB)
const CATS = ["Servicios generales", "Impresión", "Influencers", "Eventos", "Medios y publicidad", "Otros"];

const clip = (s, n) => String(s == null ? "" : s).slice(0, n);

// Solo Admin total, Admin y Administración (activos).
async function who(req){
  const tok = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  const url = process.env.SUPABASE_URL, apikey = process.env.SUPABASE_KEY;
  if (!tok || !url || !apikey || tok === process.env.CRON_SECRET) return null;
  const u = await fetch(`${url}/auth/v1/user`, { headers: { apikey, Authorization: `Bearer ${tok}` } }).then(r => r.ok ? r.json() : null).catch(() => null);
  if (!u?.id) return null;
  const rows = await fetch(`${url}/rest/v1/members?select=role,active,person_id&user_id=eq.${encodeURIComponent(u.id)}`, { headers: { apikey, Authorization: `Bearer ${tok}` } }).then(r => r.ok ? r.json() : []).catch(() => []);
  const m = Array.isArray(rows) && rows.find(x => x.active && ROLES.includes(x.role));
  return m ? { id: m.person_id || u.id, role: m.role } : null;
}

// Lo que tiene que devolver Claude (salida estructurada: siempre este JSON). Lo que no está en la factura: "" o 0.
const num = { type: "number" }, str = { type: "string" };
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["es_factura", "proveedor", "ruc", "timbrado", "numero", "fecha", "condicion", "moneda", "cliente", "cliente_ruc", "items", "exentas", "gravado_5", "gravado_10", "iva_5", "iva_10", "total", "tipo_gasto", "resumen", "confianza", "notas"],
  properties: {
    es_factura: { type: "boolean" },
    proveedor: str, ruc: str, timbrado: str, numero: str,
    fecha: str, condicion: str, moneda: str, cliente: str, cliente_ruc: str,
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["cantidad", "descripcion", "precio_unitario", "iva", "total"],
        properties: { cantidad: num, descripcion: str, precio_unitario: num, iva: { type: "string", enum: ["10", "5", "exenta", ""] }, total: num },
      },
    },
    exentas: num, gravado_5: num, gravado_10: num, iva_5: num, iva_10: num, total: num,
    tipo_gasto: { type: "string", enum: CATS },
    resumen: str,
    confianza: { type: "string", enum: ["alta", "media", "baja"] },
    notas: str,
  },
};

const SYSTEM = `Leés facturas de proveedores de Paraguay para el área de Administración de Marketing de Retail S.A. (supermercados Superseis, Stock y Delimarket).
Devolvés solo los datos que están escritos en la factura, en el formato pedido. Nunca inventes: si un dato no se ve o no se puede leer, dejalo vacío ("") o en 0.
- proveedor: la razón social o el nombre del emisor (quien factura), como está escrito. ruc: el RUC del emisor (ej.: 80012345-6). timbrado: el número de timbrado.
- numero: el número de la factura tal cual (ej.: 001-001-0001234). fecha: la fecha de emisión en formato AAAA-MM-DD. condicion: "Contado" o "Crédito" si figura.
- moneda: "PYG" para guaraníes (lo normal) o la que figure (USD…). cliente y cliente_ruc: a nombre de quién está la factura.
- items: cada línea del detalle, en el orden de la factura: cantidad, descripción, precio unitario, IVA ("10", "5" o "exenta"; "" si no se ve) y el total de la línea.
- Los montos en guaraníes van como números enteros, sin puntos de miles (Gs. 1.500.000 → 1500000). En otra moneda, con decimales si los tiene.
- exentas, gravado_5, gravado_10: los subtotales por tasa; iva_5 e iva_10: la liquidación del IVA; total: el total a pagar.
- tipo_gasto: el que mejor corresponda de la lista (Servicios generales: luz, internet, alquileres, limpieza, mantenimiento…; Impresión: cartelería, banners, ploteos, folletos, imprenta; Influencers; Eventos: catering, sonido, alquiler de equipos para eventos…; Medios y publicidad: radio, TV, diarios, pauta, vía pública; Otros).
- resumen: una frase corta de qué se compró (ej.: "60 banners roll up para la Corrida San Bernardino").
- confianza: "alta" si todo se lee bien, "media" si hay partes dudosas, "baja" si la imagen es mala o no se pudo leer casi nada. En notas, qué no se pudo leer o qué revisar (o "").
- Si el archivo no es una factura (ej.: un presupuesto, un recibo, una foto cualquiera), es_factura = false y en notas decí qué es.`;

module.exports = async (req, res, b) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Usá POST." });
  const me = await who(req);
  if (!me) return res.status(401).json({ ok: false, error: "Solo Administración de Marketing, Admin y Admin total pueden leer facturas." });
  const files = (Array.isArray(b.files) ? b.files : []).slice(0, 4).filter(f => f && TYPES.includes(f.type) && typeof f.data === "string" && /^[A-Za-z0-9+/=]+$/.test(f.data.slice(0, 200)));
  if (!files.length) return res.status(400).json({ ok: false, error: "Mandá la factura en PDF o en foto (JPG o PNG)." });
  if (files.reduce((a, f) => a + f.data.length, 0) > MAX_B64) return res.status(413).json({ ok: false, error: "La factura es muy pesada para leerla: subí una foto o un PDF más liviano." });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ ok: false, code: "nokey", error: "Falta conectar Claude: hay que cargar la clave ANTHROPIC_API_KEY en Vercel." });

  const content = [
    ...files.map(f => f.type === "application/pdf"
      ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: f.data } }
      : { type: "image", source: { type: "base64", media_type: f.type, data: f.data } }),
    { type: "text", text: `Leé esta factura${b.name ? ` (archivo: ${clip(b.name, 120)})` : ""} y devolvé sus datos.${files.length > 1 ? " Las imágenes son páginas de la misma factura." : ""}` },
  ];
  const client = new Anthropic();
  try {
    const r = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
      // Si los filtros de seguridad frenan el pedido, se vuelve a intentar con el modelo que recomienda Anthropic.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      messages: [{ role: "user", content }],
    });
    if (r.stop_reason === "refusal") return res.status(200).json({ ok: false, error: "No se pudo leer esta factura. Completá los datos a mano." });
    if (r.stop_reason === "max_tokens") return res.status(200).json({ ok: false, error: "La factura es muy larga para leerla de una vez. Completá los datos a mano." });
    const text = (r.content || []).filter(x => x.type === "text").map(x => x.text).join("").trim();
    let data; try { data = JSON.parse(text); } catch (e) { return res.status(502).json({ ok: false, error: "Claude no devolvió los datos bien. Probá de nuevo." }); }
    return res.status(200).json({ ok: true, data, model: r.model, usage: { in: r.usage?.input_tokens || 0, out: r.usage?.output_tokens || 0 } });
  } catch (e) {
    if (e instanceof Anthropic.APIError && [400, 402, 403, 429].includes(e.status) && /credit balance|usage limit|spend(ing)? limit|regain access|billing|quota/i.test(e.message || ""))
      return res.status(429).json({ ok: false, code: "limit", error: "Se terminó el saldo o el límite de gasto de Claude: Admin total lo puede ampliar en console.anthropic.com → Settings → Limits. Mientras, completá los datos a mano." });
    if (e instanceof Anthropic.AuthenticationError) return res.status(503).json({ ok: false, code: "nokey", error: "La clave de Claude cargada en Vercel no es válida (o se dio de baja)." });
    if (e instanceof Anthropic.PermissionDeniedError) return res.status(503).json({ ok: false, code: "nokey", error: "La clave de Claude no tiene permiso para este modelo." });
    if (e instanceof Anthropic.RateLimitError) return res.status(429).json({ ok: false, error: "Hay muchos pedidos a la vez: esperá unos segundos y probá de nuevo." });
    if (e instanceof Anthropic.BadRequestError) return res.status(400).json({ ok: false, error: "Claude no aceptó el archivo: " + clip(e.message, 200) });
    if (e instanceof Anthropic.APIError) return res.status(502).json({ ok: false, error: `Claude no respondió bien (${e.status || "sin código"}). Probá de nuevo en un rato.` });
    return res.status(500).json({ ok: false, error: "No se pudo leer la factura. Revisá la conexión y probá de nuevo." });
  }
};
module.exports.SCHEMA = SCHEMA;
