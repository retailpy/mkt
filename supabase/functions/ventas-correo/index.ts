// Retail MKT Hub · ventas que llegan por correo (Publicado y alcance).
// Un script de Google, en el Gmail del equipo, revisa una vez por día (o cuando se pide desde la app) los correos de ventas y deja los archivos en el lugar privado «ventas».
//   Con la clave del script:  hay → ¿toca revisar ahora? (lo pregunta cada 5 minutos) · url {mid,i,ts,name,type} → permiso para subir ese archivo · dias {names} → permiso para subir días ya armados · fin {sent,error} → deja anotada la revisión
//   Con la sesión de Fede:    estado · pedir (revisar ahora) · script · desconectar (cambia la clave: el script viejo deja de servir)
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const URL_ = Deno.env.get("SUPABASE_URL")!;
const db = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
const now = () => new Date().toISOString();
// La revisión del día: 10:30 de Paraguay (13:30 UTC), con la venta del día anterior (los lunes, sábado y domingo). Si de lunes a viernes el Excel
// todavía no llegó, o si algo falló, se reintenta a la hora (hasta las 18). Paraguay está siempre en UTC-3.
const ms = (t: string | null) => t ? Date.parse(t) : 0, H = 36e5;
const toca = (c: any) => {
  const n = Date.now(), dia = Math.floor((n - 3 * H) / 864e5) * 864e5 + 3 * H; // medianoche de hoy en Paraguay
  const hoy = dia + 10.5 * H, turno = n >= hoy ? hoy : hoy - 864e5, wd = new Date(n - 3 * H).getUTCDay();
  const llego = ms(c.sent_at) >= dia && (c.sent || []).some((x: string) => /\.xlsx$/i.test(x));
  const espera = wd > 0 && wd < 6 && n >= hoy && n < dia + 18 * H && !llego;
  return ms(c.seen_at) < turno || ms(c.pedido_at) > ms(c.seen_at) || ((!!c.error || espera) && n - ms(c.seen_at) > H);
};

const scriptText = (secret: string, de: unknown) => `// Retail MKT Hub · ventas por correo.
// Una vez por día, o cuando se toca «Revisar ahora» en la app, revisa los correos de ventas de las personas de la lista DE y manda sus archivos (Excel o PDF) a la app.
// Solo lee: no borra, no responde y no cambia ningún correo. Tiene una clave secreta adentro: no lo compartas.
// Para ponerlo a andar: elegí «conectar» arriba y tocá Ejecutar (una sola vez).
const APP = "${URL_}/functions/v1/ventas-correo";
const CLAVE = "${secret}";
const DE = ${JSON.stringify(de)};
const TIPOS = { xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", pdf: "application/pdf" };
// Qué correos sirven, según el asunto y el nombre del archivo (lo demás que manden se ignora).
const SIRVE = { xlsx: /sku|venta/, pdf: /venta|dia.*mes.*ano/ };

function conectar() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("atender").timeBased().everyMinutes(5).create();
  revisar();
}

// Cada 5 minutos le pregunta a la app si toca revisar. Si no toca, no abre el correo.
function atender() {
  if (pedir({ action: "hay" }).revisar) revisar();
}

function revisar() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  const P = PropertiesService.getScriptProperties(), hechos = (P.getProperty("hechos") || "").split(",").filter(String);
  const t0 = Date.now(), enviados = [];
  let error = "";
  try {
    const q = "from:(" + DE.map(function (d) { return d.de; }).join(" OR ") + ") has:attachment newer_than:60d";
    const msgs = [];
    GmailApp.getMessagesForThreads(GmailApp.search(q, 0, 200)).forEach(function (l) { l.forEach(function (m) { msgs.push(m); }); });
    msgs.sort(function (a, b) { return a.getDate() - b.getDate(); });
    for (const m of msgs) {
      const id = m.getId();
      if (hechos.indexOf(id) >= 0) continue;
      if (Date.now() - t0 > 240000) { error = "Quedaron correos por leer: siguen en la próxima revisión."; break; }
      const from = m.getFrom().toLowerCase(), d = DE.filter(function (x) { return from.indexOf(x.de.toLowerCase()) >= 0; })[0];
      if (!d) continue;
      try {
        m.getAttachments({ includeInlineImages: false }).forEach(function (a, i) {
          const name = a.getName(), txt = (m.getSubject() + " " + name).normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase();
          if (name.toLowerCase().slice(-d.tipo.length - 1) !== "." + d.tipo || !SIRVE[d.tipo].test(txt)) return;
          const r = pedir({ action: "url", mid: id, i: i, ts: m.getDate().getTime(), name: name, type: d.tipo });
          if (!r.ok) throw new Error(r.error || "la app no respondió");
          const s = UrlFetchApp.fetch(r.url, { method: "put", contentType: TIPOS[d.tipo], payload: a.getBytes(), muteHttpExceptions: true });
          if (s.getResponseCode() >= 300) throw new Error("no se pudo subir (" + s.getResponseCode() + ")");
          enviados.push(name);
        });
        hechos.push(id);
        P.setProperty("hechos", hechos.slice(-450).join(","));
      } catch (e) { error = m.getSubject() + ": " + e.message; }
    }
    const ids = msgs.map(function (m) { return m.getId(); }); // se olvidan los que ya tienen más de 60 días
    P.setProperty("hechos", hechos.filter(function (x) { return ids.indexOf(x) >= 0; }).slice(-450).join(","));
  } catch (e) { error = e.message; }
  const f = pedir({ action: "fin", sent: enviados, error: error });
  lock.releaseLock();
  Logger.log(!f.ok ? "La app no respondió: " + (f.error || "") : error ? "Hubo un problema: " + error : "Listo. Archivos enviados: " + (enviados.join(", ") || "ninguno nuevo"));
}

function pedir(b) {
  b.secret = CLAVE;
  try {
    return JSON.parse(UrlFetchApp.fetch(APP, { method: "post", contentType: "application/json", payload: JSON.stringify(b), muteHttpExceptions: true }).getContentText());
  } catch (e) { return { ok: false, error: e.message }; }
}
`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "Método no permitido" }, 405);
  let b: any; try { b = await req.json(); } catch { return json({ ok: false, error: "Pedido inválido" }, 400); }
  const { data: c } = await db.from("ventas_correo").select("*").eq("id", 1).single();
  if (!c) return json({ ok: false, error: "Falta la configuración" }, 500);
  if (["hay", "url", "fin", "dias"].includes(b?.action)) {
    if (typeof b.secret !== "string" || b.secret !== c.secret) return json({ ok: false, error: "La clave cambió: copiá de nuevo el script desde la app" }, 401);
    if (b.action === "hay") {
      await db.from("ventas_correo").update({ vivo_at: now() }).eq("id", 1);
      return json({ ok: true, revisar: toca(c) });
    }
    if (b.action === "fin") {
      const sent = (Array.isArray(b.sent) ? b.sent : []).slice(0, 20).map((x: unknown) => String(x).slice(0, 120));
      const { error } = await db.from("ventas_correo").update({ seen_at: now(), vivo_at: now(), error: b.error ? String(b.error).slice(0, 300) : null, ...(sent.length ? { sent, sent_at: now() } : {}) }).eq("id", 1);
      return json({ ok: !error });
    }
    if (b.action === "dias") { // carga de meses anteriores: solo nombres de la carpeta «dias» (día, resumen del mes, serie del mes o maestro)
      const L = (Array.isArray(b.names) ? b.names : []).map(String);
      if (!L.length || L.length > 40 || L.some((n: string) => !/^(\d{4}-\d\d-\d\d|(mes|serie)-\d{4}-\d\d|maestro)$/.test(n))) return json({ ok: false, error: "Pedido inválido" }, 400);
      const R = await Promise.all(L.map((n: string) => db.storage.from("ventas").createSignedUploadUrl(`dias/${n}.json.gz`, { upsert: true })));
      return R.some((r) => r.error) ? json({ ok: false, error: "No se pudo preparar la subida" }, 500) : json({ ok: true, urls: Object.fromEntries(L.map((n: string, i: number) => [n, R[i].data!.signedUrl])) });
    }
    const ts = new Date(Number(b.ts)), type = String(b.type);
    if (!["xlsx", "pdf"].includes(type) || !/^[\w-]{6,40}$/.test(String(b.mid)) || isNaN(+ts)) return json({ ok: false, error: "Pedido inválido" }, 400);
    // El nombre empieza con la fecha del correo: la app los carga en orden y, si un día viene dos veces, queda el último.
    const name = String(b.name || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\.\w+$/, "").replace(/[^\w.-]+/g, " ").trim().slice(0, 90) || "ventas";
    const path = `${ts.toISOString().slice(0, 19).replace(/\D/g, "")}_${b.mid}_${Number(b.i) || 0}_${name}.${type}`;
    const { data, error } = await db.storage.from("ventas").createSignedUploadUrl(path, { upsert: true });
    return error ? json({ ok: false, error: "No se pudo preparar la subida" }, 500) : json({ ok: true, url: data.signedUrl });
  }
  const { data: u } = await db.auth.getUser((req.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""));
  if (!u?.user) return json({ ok: false, error: "Iniciá sesión en la app" }, 401);
  const { data: m } = await db.from("members").select("person_id, role, active").eq("user_id", u.user.id).maybeSingle();
  if (!m?.active || m.role !== "Admin total" || m.person_id !== "fede") return json({ ok: false, error: "Sin acceso" }, 403);
  if (b?.action === "estado") return json({ ok: true, seen: c.seen_at, vivo: c.vivo_at, pedido: c.pedido_at, sentAt: c.sent_at, sent: c.sent || [], error: c.error });
  if (b?.action === "pedir") {
    const { error } = await db.from("ventas_correo").update({ pedido_at: now() }).eq("id", 1);
    return json({ ok: !error });
  }
  if (b?.action === "script") return json({ ok: true, script: scriptText(c.secret, c.remitentes) });
  if (b?.action === "desconectar") {
    const secret = [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, "0")).join("");
    const { error } = await db.from("ventas_correo").update({ secret, seen_at: null, vivo_at: null, pedido_at: null, error: null }).eq("id", 1);
    return json({ ok: !error });
  }
  return json({ ok: false, error: "Acción desconocida" }, 400);
});
