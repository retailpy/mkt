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
