// v482 · Locales de Administración de Marketing: lee un archivo con los datos de contacto de los locales (PDF, foto, o un Excel que
// la app ya pasó a texto en el navegador) con Claude y devuelve una fila por local, unida al local de la app que corresponde.
// La app muestra la vista previa y, cuando la persona confirma, carga encargado, teléfono, correo y horario en cada local.
// No es una función aparte (el plan de Vercel admite 12): la atiende /api/agente con action:"contactos".
//   POST /api/agente { action:"contactos", name?, locales:[{ id, n }], files?:[{ type, data:"<base64>" }], text?:"<tabla en texto>" }
//   (sesión de Admin total, Admin o Administración) → { ok:true, data:{ filas:[…], notas, confianza }, model }  o  { ok:false, error }
const Anthropic = require("@anthropic-ai/sdk").default;

const MODEL = "claude-opus-5-5";
const ROLES = ["Admin total", "Admin", "Administración"];
const TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_B64 = 4.2 * 1024 * 1024; // el pedido entero tiene que entrar en el límite de Vercel (4,5 MB)
const MAX_TEXT = 400000;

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

const str = { type: "string" };
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["es_lista", "filas", "confianza", "notas"],
  properties: {
    es_lista: { type: "boolean" },
    filas: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["local_id", "nombre_archivo", "encargado", "telefono", "correo", "horario", "direccion", "otros"],
        properties: {
          local_id: str, nombre_archivo: str, encargado: str, telefono: str, correo: str, horario: str, direccion: str, otros: str,
        },
      },
    },
    confianza: { type: "string", enum: ["alta", "media", "baja"] },
    notas: str,
  },
};

const SYSTEM = `Leés listas de contactos de los locales de Retail S.A. (supermercados Superseis, Stock y Delimarket, en Paraguay) para el área de Administración de Marketing.
Te paso la lista de locales que tiene la app (id y nombre) y un archivo (PDF, foto o una planilla pasada a texto) con los datos de contacto de cada local.
Devolvé una fila por cada local que aparece en el archivo, en el formato pedido. Nunca inventes: si un dato no está, dejalo vacío ("").
- local_id: el id del local de la app que corresponde a esa fila. Uní por nombre, número de sucursal o ciudad (ej.: "S6 Mcal. López", "Superseis Mariscal López" y "Sucursal 12 - Mcal López" son el mismo local si así figura en la lista). Si no estás seguro o el local no está en la lista, dejalo "".
- nombre_archivo: el nombre del local tal como figura en el archivo.
- encargado: el nombre de la persona a cargo del local (gerente, encargado, jefe de local). Si hay varios contactos, el principal; los demás van en otros.
- telefono: el teléfono o celular del local o del encargado, como está escrito (ej.: 0981 123 456). Si hay más de uno, separalos con " / ".
- correo: el correo electrónico. horario: el horario de atención si figura. direccion: la dirección si figura.
- otros: cualquier otro dato útil de esa fila, corto (ej.: "Subgerente: Ana Pérez 0982 …", "Interno 123").
- confianza: "alta" si todo se lee bien y las uniones son claras; "media" si hay dudas; "baja" si casi no se pudo leer.
- notas: qué revisar (filas que no se pudieron unir, datos ilegibles) o "".
- Si el archivo no es una lista de contactos de locales, es_lista = false, filas vacía, y en notas decí qué es.`;

module.exports = async (req, res, b) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Usá POST." });
  const me = await who(req);
  if (!me) return res.status(401).json({ ok: false, error: "Solo Administración de Marketing, Admin y Admin total pueden cargar los contactos." });
  const locales = (Array.isArray(b.locales) ? b.locales : []).slice(0, 400)
    .map(l => ({ id: clip(l && l.id, 60), n: clip(l && l.n, 120) })).filter(l => l.id && l.n);
  if (!locales.length) return res.status(400).json({ ok: false, error: "Falta la lista de locales de la app." });
  const files = (Array.isArray(b.files) ? b.files : []).slice(0, 4).filter(f => f && TYPES.includes(f.type) && typeof f.data === "string" && /^[A-Za-z0-9+/=]+$/.test(f.data.slice(0, 200)));
  const text = typeof b.text === "string" ? b.text.slice(0, MAX_TEXT) : "";
  if (!files.length && !text.trim()) return res.status(400).json({ ok: false, error: "Mandá el archivo de contactos en Excel, PDF o foto." });
  if (files.reduce((a, f) => a + f.data.length, 0) + text.length > MAX_B64) return res.status(413).json({ ok: false, error: "El archivo es muy pesado para leerlo: probá con uno más liviano." });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ ok: false, code: "nokey", error: "Falta conectar Claude: hay que cargar la clave ANTHROPIC_API_KEY en Vercel." });

  const list = locales.map(l => `${l.id}\t${l.n}`).join("\n");
  const content = [
    ...files.map(f => f.type === "application/pdf"
      ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: f.data } }
      : { type: "image", source: { type: "base64", media_type: f.type, data: f.data } }),
    ...(text.trim() ? [{ type: "text", text: `<planilla>\n${text}\n</planilla>` }] : []),
    { type: "text", text: `<locales_de_la_app>\nid\tnombre\n${list}\n</locales_de_la_app>\n\nLeé este archivo de contactos${b.name ? ` (archivo: ${clip(b.name, 120)})` : ""} y devolvé una fila por local, unida al id de la lista.` },
  ];
  const client = new Anthropic();
  try {
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 32000,
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
      // Si los filtros de seguridad frenan el pedido, se vuelve a intentar con el modelo que recomienda Anthropic.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      messages: [{ role: "user", content }],
    });
    const r = await stream.finalMessage();
    if (r.stop_reason === "refusal") return res.status(200).json({ ok: false, error: "No se pudo leer este archivo. Cargá los datos a mano." });
    if (r.stop_reason === "max_tokens") return res.status(200).json({ ok: false, error: "El archivo es muy largo para leerlo de una vez: dividilo en partes." });
    const out = (r.content || []).filter(x => x.type === "text").map(x => x.text).join("").trim();
    let data; try { data = JSON.parse(out); } catch (e) { return res.status(502).json({ ok: false, error: "Claude no devolvió los datos bien. Probá de nuevo." }); }
    const ids = new Set(locales.map(l => l.id));
    data.filas = (Array.isArray(data.filas) ? data.filas : []).map(f => ({ ...f, local_id: ids.has(f.local_id) ? f.local_id : "" }));
    return res.status(200).json({ ok: true, data, model: r.model, usage: { in: r.usage?.input_tokens || 0, out: r.usage?.output_tokens || 0 } });
  } catch (e) {
    if (e instanceof Anthropic.APIError && [400, 402, 403, 429].includes(e.status) && /credit balance|usage limit|spend(ing)? limit|regain access|billing|quota/i.test(e.message || ""))
      return res.status(429).json({ ok: false, code: "limit", error: "Se terminó el saldo o el límite de gasto de Claude: Admin total lo puede ampliar en console.anthropic.com → Settings → Limits. Mientras, cargá los datos a mano." });
    if (e instanceof Anthropic.AuthenticationError) return res.status(503).json({ ok: false, code: "nokey", error: "La clave de Claude cargada en Vercel no es válida (o se dio de baja)." });
    if (e instanceof Anthropic.PermissionDeniedError) return res.status(503).json({ ok: false, code: "nokey", error: "La clave de Claude no tiene permiso para este modelo." });
    if (e instanceof Anthropic.RateLimitError) return res.status(429).json({ ok: false, error: "Hay muchos pedidos a la vez: esperá unos segundos y probá de nuevo." });
    if (e instanceof Anthropic.BadRequestError) return res.status(400).json({ ok: false, error: "Claude no aceptó el archivo: " + clip(e.message, 200) });
    if (e instanceof Anthropic.APIError) return res.status(502).json({ ok: false, error: `Claude no respondió bien (${e.status || "sin código"}). Probá de nuevo en un rato.` });
    return res.status(500).json({ ok: false, error: "No se pudo leer el archivo. Revisá la conexión y probá de nuevo." });
  }
};
module.exports.SCHEMA = SCHEMA;
