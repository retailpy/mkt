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
