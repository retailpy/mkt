// Retail MKT Hub · integraciones del chat: búsqueda de GIFs (GIPHY), biblioteca de stickers y fotos del chat en Google Drive.
// Las claves quedan en la base (tabla integration_config, sin acceso desde la app); el navegador nunca las ve.
// Acciones (POST { action, ... }, con la sesión de la persona):
//   status · set_giphy {key} · script · set_sticker_url {url}       → solo Admin total
//   gifs {q} · stickers · sticker_upload {name,type,data}           → cualquier persona del equipo
//   chat_image {type,data} · chat_image_delete {id}                  → fotos del chat (carpeta "Fotos Retail MKT", una carpeta por mes)
//   fetch_image {url}                                               → baja una imagen pegada que llegó como link (la devuelve en base64)
//   diag {kind,info}                                                → diagnóstico de la app (solo queda en el registro)
//   boceto_upload {job,name,type,data} · boceto_delete {id}          → bocetos de los pedidos (carpeta de Bocetos, una carpeta por mes)
//   boceto_session {job,name,type,size} · boceto_done {id}            → v345: bocetos de hasta 100 MB, directo a Drive (el navegador sube el archivo)
//   doc_session {name,type,size} · doc_done {id} · doc_folder        → documentos del chat, en su formato original ("Documentos Retail MKT", una carpeta por mes)
//   adm_session {what,name,type,size,month} · adm_done {id,desc} · adm_folder {what,month} → v469: lo de Administración de Marketing en Drive
//     ("Administración de Marketing" → año → "MM Mes" → "Facturas" o "Fotos de evidencia"; privada) · solo Admin total, Admin y Administración
//     (fact_session / fact_done / fact_folder: lo mismo con what:"fact", de la v466)
//   tendencias {area:"dg"|"cm"|"ideas", force?}                      → campañas, piezas y contenidos con foto, en español (force: solo Admin total)
//   noticias {force?}                                                → lo que sale en los medios de Paraguay sobre Retail S.A. y sus marcas (3 meses)
//   banco_list {force?} · banco_session {folder,name,type,size} · banco_done {id} → v511: Banco de Imágenes («Productos Generales» en Drive):
//     lee las carpetas y fotos (queda en s:BANCO_DRIVE para todo el equipo) y sube un producto nuevo a la carpeta elegida (script versión 12)
import { createClient } from "npm:@supabase/supabase-js@2";
import { parseOfertas, periodo, PARSE_V, nombreOfertas, excelOfertas, FUENTES, FOLLETOS_ID, VIEJA_S6_ID, clasificar, marcaDe } from "./comercial.ts";
import { armar } from "./tendencias.ts";
import { buscarNoticias, juntarNoticias } from "./noticias.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const FOLDER_ID = "1EwWLkJ3XCl927Yi0ryCvFC807Vdp0iFk"; // carpeta "Stickers Retail MKT"
const CHAT_FOLDER_ID = "13L9Y3QcGbymgMStbaCHmR7F2MZaoBxVw"; // carpeta "Fotos Retail MKT" (adentro, una carpeta por mes)
const BOCETO_FOLDER_ID = "11CTrI4SXqPnHj6an0xwcFnDy7lbU1XJK"; // carpeta de los bocetos de los pedidos (adentro, una carpeta por mes)
const COMERCIAL_FOLDER_ID = "1ciqZuhAtcIa-_OYYutd-8Zq8CTPZS-5N"; // ofertas de Comercial: los Excel "PUBLICADAS" de cada quincena (solo lectura)
const VIDEO_FOLDER_ID = "1OZxiVg0RQlJL2PUDLUXkct5NAFIGw09o"; // videos editados de CM (adentro, una carpeta por mes con el año)
const BACKUP_FOLDER_ID = "1A_WCm2AkSN9H6GdNazCk-9L4ngoaNWfZ"; // respaldo de las ofertas: el Excel de cada quincena, en la carpeta del mes y año de la oferta
const BANCO_FOLDER_ID = "1pPH3nUKs9HuyDorY50tKB53-3xwrpekX"; // v511: Banco de Imágenes, carpeta «Productos Generales» (fotos de productos; el nombre del archivo es el código)
const DOCS_FOLDER_ID = "1w0G3EphbFMN6rKWVvEoybBWxr9PJZKz3"; // documentos del chat (PDF, fotos en alta, videos, Word…): "Documentos Retail MKT", una carpeta por mes
const MAX_BYTES = 400 * 1024;
const CHAT_MAX = 4 * 1024 * 1024; // la app achica las fotos antes de subirlas (suelen quedar en 200-600 KB)
const BOCETO_MAX = 10 * 1024 * 1024; // boceto liviano para ver cómo va (el original va en los links del pedido)
const BOCETO_BIG = 100 * 1024 * 1024; // v345: bocetos subidos directo a Drive (varios a la vez), hasta 100 MB cada uno
const TYPES = ["image/png", "image/webp", "image/gif", "image/jpeg"];
const SCRIPT_V = 12; // versión del script de Drive que necesita la app (12: Banco de Imágenes, leer «Productos Generales» y subir productos · 11: carpeta «Administración de Marketing» → año → mes → Facturas y Fotos de evidencia · 10: copia de las facturas · 9: bocetos grandes directo a la carpeta de Bocetos · 2: fotos del chat por mes · 3: bocetos · 4: Comercial y videos de CM · 5: respaldo de las ofertas · 6: documentos del chat · 7: ofertas de Superseis, Stock y Delimarket en varias carpetas · 8: carpeta «MKT - FOLLETOS» de las quincenales)
const SCRIPT_RE = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,}\/exec$/;
const thumb = (id: string) => `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w320`;

const cfg = async () => (await db.from("integration_config").select("*").eq("id", 1).single()).data;

// El script que se pega en script.google.com (lleva la clave secreta adentro: no compartirlo).
const scriptText = (secret: string) => `// Retail MKT Hub · stickers, fotos del chat, bocetos, ofertas de Comercial y videos de CM en Google Drive.
//   Stickers → carpeta "Stickers Retail MKT".
//   Fotos del chat → carpeta "Fotos Retail MKT", con una carpeta por mes adentro (ej.: "2026-10 Octubre").
//   Bocetos de los pedidos → su carpeta, también con una carpeta por mes.
//   Comercial → lee (sin cambiar nada) los Excel de las carpetas de ofertas (Superseis, Stock y Delimarket: quincenales,
//   fin de semana, Express e Imbatibles, y la carpeta «MKT - FOLLETOS» con los FINAL de las quincenales), con sus subcarpetas.
//   Videos editados de CM → su carpeta, con una carpeta por mes y año; el video se sube directo a Drive.
//   Respaldo de las ofertas → el Excel de cada quincena, el día que empieza, en la carpeta del mes y año de la oferta.
//   Banco de Imágenes (versión 12) → lee las carpetas y fotos de «Productos Generales» y sube los productos nuevos a la carpeta elegida.
//   Documentos del chat (PDF, fotos en alta, videos, Word, Excel…) → "Documentos Retail MKT", una carpeta por mes; se suben directo a Drive, en su formato original.
//   Administración de Marketing (versión 11) → "Administración de Marketing" (la crea sola) → una carpeta por año → una por mes → "Facturas" y "Fotos de evidencia"; NO se comparte: solo la ve esta cuenta de Drive.
// Pegalo en script.google.com y publicalo como Aplicación web (Ejecutar como: Yo · Acceso: Cualquier usuario).
// Si ya estaba publicado: Implementar → Administrar implementaciones → lápiz → Versión: Nueva versión → Implementar
// (así queda la misma URL). Tiene una clave secreta adentro: no lo compartas.
const VERSION = ${SCRIPT_V};
const SECRET = "${secret}";
const FOLDER_ID = "${FOLDER_ID}";
const CHAT_FOLDER_ID = "${CHAT_FOLDER_ID}";
const BOCETO_FOLDER_ID = "${BOCETO_FOLDER_ID}";
const COMERCIAL_FOLDER_ID = "${COMERCIAL_FOLDER_ID}";
const COMERCIAL_FOLDERS = ${JSON.stringify(FUENTES.map((f) => f.id))};
const VIDEO_FOLDER_ID = "${VIDEO_FOLDER_ID}";
const BACKUP_FOLDER_ID = "${BACKUP_FOLDER_ID}";
const DOCS_FOLDER_ID = "${DOCS_FOLDER_ID}";
const BANCO_FOLDER_ID = "${BANCO_FOLDER_ID}";
const ADM_NAME = "Administración de Marketing";
const ADM_KINDS = { fact: "Facturas", foto: "Fotos de evidencia" };
const MAX_BYTES = ${MAX_BYTES};
const CHAT_MAX = ${CHAT_MAX};
const BOCETO_MAX = ${BOCETO_MAX};
const BOCETO_BIG = ${BOCETO_BIG};
const TYPES = ${JSON.stringify(TYPES)};
const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

function doGet(e){
  if (e.parameter.k !== SECRET) return out({ ok: false, error: "no autorizado" });
  if (e.parameter.v) return out({ ok: true, version: VERSION });
  const files = DriveApp.getFolderById(FOLDER_ID).getFiles(), list = [];
  while (files.hasNext()){
    const f = files.next();
    if (TYPES.indexOf(f.getMimeType()) < 0) continue;
    list.push({ id: f.getId(), name: f.getName(), by: f.getDescription() || "", ts: f.getDateCreated().toISOString() });
  }
  list.sort((a, b) => b.ts.localeCompare(a.ts));
  return out({ ok: true, stickers: list });
}

// La carpeta del mes dentro de una carpeta (Fotos o Bocetos); si todavía no existe, se crea.
function monthFolder(rootId, ymWanted){
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const ym = /^\\d{4}-\\d{2}$/.test(ymWanted || "") ? ymWanted : Utilities.formatDate(new Date(), "America/Asuncion", "yyyy-MM");
    const root = DriveApp.getFolderById(rootId), name = ym + " " + MESES[Number(ym.slice(5)) - 1], it = root.getFoldersByName(name);
    return it.hasNext() ? it.next() : root.createFolder(name);
  } finally { lock.releaseLock(); }
}

function doPost(e){
  let b; try { b = JSON.parse(e.postData.contents); } catch (err){ return out({ ok: false, error: "pedido inválido" }); }
  if (b.k !== SECRET) return out({ ok: false, error: "no autorizado" });
  if (b.kind === "trash") return trash(b);
  if (b.kind === "boceto") return boceto(b);
  if (b.kind === "boceto_session") return bocetoSession(b);
  if (b.kind === "boceto_done") return bocetoDone(b);
  if (b.kind === "comercial_list") return comercialList(b);
  if (b.kind === "comercial_file") return comercialFile(b);
  if (b.kind === "video_folder") return out({ ok: true, folder: monthFolder(VIDEO_FOLDER_ID).getUrl() });
  if (b.kind === "video_session") return videoSession(b);
  if (b.kind === "video_done") return videoDone(b);
  if (b.kind === "doc_folder") return docFolder();
  if (b.kind === "doc_session") return docSession(b);
  if (b.kind === "doc_done") return docDone(b);
  if (b.kind === "adm_folder") return admFolderOut(b);
  if (b.kind === "adm_session") return admSession(b);
  if (b.kind === "adm_done") return admDone(b);
  if (b.kind === "backup_copy") return backupCopy(b);
  if (b.kind === "banco_list") return bancoList();
  if (b.kind === "banco_session") return bancoSession(b);
  if (b.kind === "banco_done") return bancoDone(b);
  if (b.kind === "backup_file") return backupFile(b);
  if (TYPES.indexOf(b.type) < 0) return out({ ok: false, error: "tipo de imagen no permitido" });
  const chat = b.kind === "chat", bytes = Utilities.base64Decode(b.data || "");
  if (!bytes.length || bytes.length > (chat ? CHAT_MAX : MAX_BYTES)) return out({ ok: false, error: chat ? "la foto supera 4 MB" : "la imagen supera 400 KB" });
  const folder = chat ? monthFolder(CHAT_FOLDER_ID) : DriveApp.getFolderById(FOLDER_ID);
  const f = folder.createFile(Utilities.newBlob(bytes, b.type, String(b.name || (chat ? "foto" : "sticker")).slice(0, 60)));
  f.setDescription(String(b.by || "").slice(0, 40));
  try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (err){}
  if (chat) return out({ ok: true, file: { id: f.getId(), name: f.getName() } });
  return out({ ok: true, sticker: { id: f.getId(), name: f.getName(), by: f.getDescription(), ts: f.getDateCreated().toISOString() } });
}

// Boceto de un pedido (imagen, PDF, logo… liviano): a la carpeta del mes dentro de la carpeta de Bocetos.
function boceto(b){
  const bytes = Utilities.base64Decode(b.data || "");
  if (!bytes.length || bytes.length > BOCETO_MAX) return out({ ok: false, error: "el boceto supera 10 MB" });
  const f = monthFolder(BOCETO_FOLDER_ID).createFile(Utilities.newBlob(bytes, String(b.type || "application/octet-stream"), String(b.name || "boceto").slice(0, 120)));
  f.setDescription(String(b.by || "").slice(0, 40));
  try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (err){}
  return out({ ok: true, file: { id: f.getId(), name: f.getName(), mime: f.getMimeType(), size: f.getSize() } });
}

// Bocetos grandes (v345, hasta 100 MB): se abre una subida directa a la carpeta del mes de Bocetos y el navegador manda el archivo.
function bocetoSession(b){
  const folder = monthFolder(BOCETO_FOLDER_ID), size = Number(b.size) || 0;
  if (!size || size > BOCETO_BIG) return out({ ok: false, error: "el boceto supera 100 MB" });
  const res = UrlFetchApp.fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id,name,mimeType,size", {
    method: "post", contentType: "application/json; charset=UTF-8", muteHttpExceptions: true,
    headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken(), "X-Upload-Content-Type": String(b.type || "application/octet-stream"), "X-Upload-Content-Length": String(size), Origin: String(b.origin || "") },
    payload: JSON.stringify({ name: String(b.name || "boceto").slice(0, 160), parents: [folder.getId()], description: String(b.by || "").slice(0, 40) }),
  });
  const url = res.getHeaders()["Location"] || res.getHeaders()["location"];
  if (res.getResponseCode() >= 300 || !url) return out({ ok: false, error: "Drive no abrió la subida (" + res.getResponseCode() + ")" });
  return out({ ok: true, url: url });
}
function bocetoDone(b){
  let f; try { f = DriveApp.getFileById(String(b.id || "")); } catch (err){ return out({ ok: false, error: "no existe" }); }
  let ok = false; for (const ps = f.getParents(); ps.hasNext();){ const p = ps.next(); for (const pp = p.getParents(); pp.hasNext();) if (pp.next().getId() === BOCETO_FOLDER_ID) ok = true; }
  if (!ok) return out({ ok: false, error: "no es de la carpeta de bocetos" });
  try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (err){}
  return out({ ok: true, name: f.getName(), mime: f.getMimeType(), size: f.getSize() });
}

// Comercial: los archivos de una carpeta de ofertas y de sus subcarpetas (hasta 2 niveles). Solo se leen; no se cambia nada.
function comercialList(b){
  const id = b.folder ? String(b.folder) : COMERCIAL_FOLDER_ID;
  if (COMERCIAL_FOLDERS.indexOf(id) < 0) return out({ ok: false, error: "no es una carpeta de ofertas" });
  let root; try { root = DriveApp.getFolderById(id); root.getName(); } catch (err){ return out({ ok: false, error: "No se puede abrir la carpeta (" + (err.message || err) + ")" }); }
  const list = [];
  const walk = (folder, path, depth) => {
    for (const files = folder.getFiles(); files.hasNext() && list.length < 800;){ const f = files.next();
      list.push({ id: f.getId(), name: f.getName(), modified: f.getLastUpdated().toISOString(), created: f.getDateCreated().toISOString(), size: f.getSize(), mime: f.getMimeType(), path: path }); }
    if (depth < 2) for (const subs = folder.getFolders(); subs.hasNext();){ const s = subs.next(); walk(s, path ? path + " / " + s.getName() : s.getName(), depth + 1); }
  };
  try { walk(root, "", 0); } catch (err){ return out({ ok: false, error: "No se pudo leer la carpeta (" + (err.message || err) + ")" }); }
  return out({ ok: true, folder: root.getName(), files: list });
}
// El archivo está en una carpeta de ofertas o en una subcarpeta (hasta 2 niveles más abajo).
function enOfertas(f){
  let nivel = [f];
  for (let d = 0; d < 3 && nivel.length; d++){
    const sig = [];
    for (const x of nivel) for (const ps = x.getParents(); ps.hasNext();){ const p = ps.next(); if (COMERCIAL_FOLDERS.indexOf(p.getId()) >= 0) return true; sig.push(p); }
    nivel = sig;
  }
  return false;
}
function comercialFile(b){
  let f; try { f = DriveApp.getFileById(String(b.id || "")); } catch (err){ return out({ ok: false, error: "no existe" }); }
  if (!enOfertas(f)) return out({ ok: false, error: "no es de las carpetas de ofertas" });
  if (f.getSize() > 15 * 1024 * 1024) return out({ ok: false, error: "archivo muy grande" });
  // Planilla de Google: se baja como Excel.
  const blob = f.getMimeType() === MimeType.GOOGLE_SHEETS
    ? UrlFetchApp.fetch("https://docs.google.com/spreadsheets/d/" + f.getId() + "/export?format=xlsx", { headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken() }, muteHttpExceptions: true }).getBlob()
    : f.getBlob();
  return out({ ok: true, name: f.getName(), modified: f.getLastUpdated().toISOString(), b64: Utilities.base64Encode(blob.getBytes()) });
}

// Video editado de CM: se abre una subida directa a Drive (carpeta del mes) y el navegador manda el video ahí.
function videoSession(b){
  const folder = monthFolder(VIDEO_FOLDER_ID), size = Number(b.size) || 0;
  if (!size || size > 5 * 1024 * 1024 * 1024) return out({ ok: false, error: "tamaño inválido" });
  const res = UrlFetchApp.fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id,name,webViewLink", {
    method: "post", contentType: "application/json; charset=UTF-8", muteHttpExceptions: true,
    headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken(), "X-Upload-Content-Type": String(b.type || "video/mp4"), "X-Upload-Content-Length": String(size), Origin: String(b.origin || "") },
    payload: JSON.stringify({ name: String(b.name || "video").slice(0, 140), parents: [folder.getId()], description: String(b.by || "").slice(0, 40) }),
  });
  const url = res.getHeaders()["Location"] || res.getHeaders()["location"];
  if (res.getResponseCode() >= 300 || !url) return out({ ok: false, error: "Drive no abrió la subida (" + res.getResponseCode() + ")" });
  return out({ ok: true, url: url, folder: folder.getUrl() });
}
function videoDone(b){
  let f; try { f = DriveApp.getFileById(String(b.id || "")); } catch (err){ return out({ ok: false, error: "no existe" }); }
  let ok = false; for (const ps = f.getParents(); ps.hasNext();){ const p = ps.next(); for (const pp = p.getParents(); pp.hasNext();) if (pp.next().getId() === VIDEO_FOLDER_ID) ok = true; }
  if (!ok) return out({ ok: false, error: "no es de la carpeta de videos" });
  try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (err){}
  return out({ ok: true, link: f.getUrl(), name: f.getName() });
}

// Documentos del chat: cualquier archivo, en su formato original, a la carpeta del mes de "Documentos Retail MKT".
// La carpeta y sus meses se ven con el link (solo ver), así cualquiera del equipo entra desde la app.
function docShare(f){ try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (err){} return f; }
function docFolder(){
  const root = docShare(DriveApp.getFolderById(DOCS_FOLDER_ID)), month = docShare(monthFolder(DOCS_FOLDER_ID));
  return out({ ok: true, folder: month.getUrl(), root: root.getUrl(), month: month.getName() });
}
function docSession(b){
  const folder = docShare(monthFolder(DOCS_FOLDER_ID)), size = Number(b.size) || 0;
  if (!size || size > 5 * 1024 * 1024 * 1024) return out({ ok: false, error: "tamaño inválido" });
  const res = UrlFetchApp.fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id,name,mimeType,size,webViewLink", {
    method: "post", contentType: "application/json; charset=UTF-8", muteHttpExceptions: true,
    headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken(), "X-Upload-Content-Type": String(b.type || "application/octet-stream"), "X-Upload-Content-Length": String(size), Origin: String(b.origin || "") },
    payload: JSON.stringify({ name: String(b.name || "documento").slice(0, 160), parents: [folder.getId()], description: String(b.by || "").slice(0, 40) }),
  });
  const url = res.getHeaders()["Location"] || res.getHeaders()["location"];
  if (res.getResponseCode() >= 300 || !url) return out({ ok: false, error: "Drive no abrió la subida (" + res.getResponseCode() + ")" });
  return out({ ok: true, url: url, folder: folder.getUrl() });
}
function docDone(b){
  let f; try { f = DriveApp.getFileById(String(b.id || "")); } catch (err){ return out({ ok: false, error: "no existe" }); }
  let ok = false; for (const ps = f.getParents(); ps.hasNext();){ const p = ps.next(); for (const pp = p.getParents(); pp.hasNext();) if (pp.next().getId() === DOCS_FOLDER_ID) ok = true; }
  if (!ok) return out({ ok: false, error: "no es de la carpeta de documentos" });
  docShare(f);
  return out({ ok: true, link: f.getUrl(), name: f.getName(), mime: f.getMimeType(), size: f.getSize() });
}

// Administración de Marketing (versión 11): todo lo del área en "Administración de Marketing" (la carpeta se crea sola en Mi unidad
// la primera vez; si ya existe con ese nombre, se usa esa) → una carpeta por año ("2026") → una por mes ("12 Diciembre") → "Facturas"
// o "Fotos de evidencia". No se comparte: solo la ve esta cuenta (o con quien la compartas a mano).
function admChild(parent, name){
  const it = parent.getFoldersByName(name); return it.hasNext() ? it.next() : parent.createFolder(name);
}
function admRoot(){
  const props = PropertiesService.getScriptProperties(), id = props.getProperty("ADM_ROOT");
  if (id){ try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (err){} }
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { const f = admChild(DriveApp.getRootFolder(), ADM_NAME); props.setProperty("ADM_ROOT", f.getId()); return f; } finally { lock.releaseLock(); }
}
function admFolder(what, ymWanted){
  const ym = /^\\d{4}-\\d{2}$/.test(ymWanted || "") ? ymWanted : Utilities.formatDate(new Date(), "America/Asuncion", "yyyy-MM"), root = admRoot();
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const year = admChild(root, ym.slice(0, 4)), month = admChild(year, ym.slice(5) + " " + MESES[Number(ym.slice(5)) - 1]);
    return admChild(month, ADM_KINDS[what] || ADM_KINDS.fact);
  } finally { lock.releaseLock(); }
}
function admFolderOut(b){
  const f = admFolder(b.what, b.month);
  return out({ ok: true, folder: f.getUrl(), root: admRoot().getUrl(), name: f.getName() });
}
function admSession(b){
  const folder = admFolder(b.what, b.month), size = Number(b.size) || 0;
  if (!size || size > 50 * 1024 * 1024) return out({ ok: false, error: "tamaño inválido" });
  const res = UrlFetchApp.fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id,name,mimeType,size,webViewLink", {
    method: "post", contentType: "application/json; charset=UTF-8", muteHttpExceptions: true,
    headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken(), "X-Upload-Content-Type": String(b.type || "application/octet-stream"), "X-Upload-Content-Length": String(size), Origin: String(b.origin || "") },
    payload: JSON.stringify({ name: String(b.name || "archivo").slice(0, 160), parents: [folder.getId()], description: String(b.by || "").slice(0, 40) }),
  });
  const url = res.getHeaders()["Location"] || res.getHeaders()["location"];
  if (res.getResponseCode() >= 300 || !url) return out({ ok: false, error: "Drive no abrió la subida (" + res.getResponseCode() + ")" });
  return out({ ok: true, url: url, folder: folder.getUrl() });
}
function admDone(b){
  let f; try { f = DriveApp.getFileById(String(b.id || "")); } catch (err){ return out({ ok: false, error: "no existe" }); }
  const rootId = admRoot().getId(); let ok = false, folder = "";
  // el archivo está en Administración de Marketing → año → mes → Facturas/Fotos (3 carpetas arriba está la raíz)
  for (const ps = f.getParents(); ps.hasNext();){ const p = ps.next(); let up = p;
    for (let k = 0; k < 4 && up; k++){ if (up.getId() === rootId){ ok = true; folder = p.getUrl(); break; } const it = up.getParents(); up = it.hasNext() ? it.next() : null; } }
  if (!ok) return out({ ok: false, error: "no es de la carpeta de Administración de Marketing" });
  if (b.desc) try { f.setDescription(String(b.desc).slice(0, 500)); } catch (err){}
  return out({ ok: true, link: f.getUrl(), name: f.getName(), mime: f.getMimeType(), size: f.getSize(), folder: folder });
}

// Respaldo de las ofertas: copia el Excel original (o guarda el que arma la app si el original ya no está) en la carpeta
// del mes y año de la oferta. Si ya hay uno con ese nombre, no lo repite.
function backupCopy(b){
  let f; try { f = DriveApp.getFileById(String(b.id || "")); } catch (err){ return out({ ok: false, error: "no existe" }); }
  if (!enOfertas(f)) return out({ ok: false, error: "no es de las carpetas de ofertas" });
  const folder = monthFolder(BACKUP_FOLDER_ID, b.ym), name = String(b.name || f.getName()).slice(0, 160), it = folder.getFilesByName(name);
  const c = it.hasNext() ? it.next() : f.makeCopy(name, folder);
  return out({ ok: true, id: c.getId(), url: c.getUrl() });
}
function backupFile(b){
  const bytes = Utilities.base64Decode(b.data || "");
  if (!bytes.length || bytes.length > 15 * 1024 * 1024) return out({ ok: false, error: "archivo inválido" });
  const folder = monthFolder(BACKUP_FOLDER_ID, b.ym), name = String(b.name || "ofertas.xlsx").slice(0, 160), it = folder.getFilesByName(name);
  const c = it.hasNext() ? it.next() : folder.createFile(Utilities.newBlob(bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", name));
  return out({ ok: true, id: c.getId(), url: c.getUrl() });
}

// Banco de Imágenes (versión 12): «Productos Generales» → grupos → carpetas → subcarpetas, con las fotos (el nombre del archivo es el código).
// La lista: folders [id, nombre, carpeta madre (índice; -1 = la principal)] · files [id, nombre, KB, carpeta (índice)]. Solo imágenes, sin la papelera.
function bancoWalk(folder, parent, depth, acc){
  const fs = folder.searchFiles("trashed = false and mimeType contains 'image/'");
  while (fs.hasNext()){ const f = fs.next(); acc.files.push([f.getId(), f.getName(), Math.max(1, Math.round(f.getSize() / 1024)), parent]); }
  if (depth >= 5) return;
  const ds = folder.searchFolders("trashed = false");
  while (ds.hasNext()){ const d = ds.next(); acc.folders.push([d.getId(), d.getName(), parent]); bancoWalk(d, acc.folders.length - 1, depth + 1, acc); }
}
function bancoList(){
  const acc = { folders: [], files: [] };
  bancoWalk(DriveApp.getFolderById(BANCO_FOLDER_ID), -1, 0, acc);
  return out({ ok: true, folders: acc.folders, files: acc.files });
}
// ¿La carpeta (o la carpeta del archivo) está dentro de «Productos Generales»?
function enBanco(folder){
  for (let up = folder, k = 0; up && k < 7; k++){ if (up.getId() === BANCO_FOLDER_ID) return true; const it = up.getParents(); up = it.hasNext() ? it.next() : null; }
  return false;
}
function bancoSession(b){
  let folder; try { folder = DriveApp.getFolderById(String(b.folder || "")); } catch (err){ return out({ ok: false, error: "no existe la carpeta" }); }
  if (folder.isTrashed() || !enBanco(folder)) return out({ ok: false, error: "no es una carpeta del Banco de Imágenes" });
  const size = Number(b.size) || 0, type = String(b.type || "");
  if (!size || size > 50 * 1024 * 1024 || !/^image\\//.test(type)) return out({ ok: false, error: "foto inválida" });
  const res = UrlFetchApp.fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id,name,mimeType,size", {
    method: "post", contentType: "application/json; charset=UTF-8", muteHttpExceptions: true,
    headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken(), "X-Upload-Content-Type": type, "X-Upload-Content-Length": String(size), Origin: String(b.origin || "") },
    payload: JSON.stringify({ name: String(b.name || "producto").slice(0, 160), parents: [folder.getId()], description: String(b.by || "").slice(0, 40) }),
  });
  const url = res.getHeaders()["Location"] || res.getHeaders()["location"];
  if (res.getResponseCode() >= 300 || !url) return out({ ok: false, error: "Drive no abrió la subida (" + res.getResponseCode() + ")" });
  return out({ ok: true, url: url });
}
function bancoDone(b){
  let f; try { f = DriveApp.getFileById(String(b.id || "")); } catch (err){ return out({ ok: false, error: "no existe" }); }
  let ok = false, parent = ""; for (const ps = f.getParents(); ps.hasNext();){ const p = ps.next(); if (enBanco(p)){ ok = true; parent = p.getId(); } }
  if (!ok) return out({ ok: false, error: "no es del Banco de Imágenes" });
  return out({ ok: true, id: f.getId(), name: f.getName(), kb: Math.max(1, Math.round(f.getSize() / 1024)), folder: parent });
}

// Borrar una foto del chat o un boceto (va a la papelera de Drive): solo si está en esas carpetas y lo subió esa persona
// (Admin total puede borrar cualquier boceto).
function trash(b){
  let f; try { f = DriveApp.getFileById(String(b.id || "")); } catch (err){ return out({ ok: false, error: "no existe" }); }
  if (!b.admin && (!b.by || f.getDescription() !== String(b.by))) return out({ ok: false, error: "no es tuya" });
  const roots = [CHAT_FOLDER_ID, BOCETO_FOLDER_ID]; let inChat = false;
  for (const ps = f.getParents(); ps.hasNext();){
    const p = ps.next(); if (roots.indexOf(p.getId()) >= 0) inChat = true;
    for (const pp = p.getParents(); pp.hasNext();) if (roots.indexOf(pp.next().getId()) >= 0) inChat = true;
  }
  if (!inChat) return out({ ok: false, error: "no es una foto del chat ni un boceto" });
  f.setTrashed(true);
  return out({ ok: true });
}
`;

async function giphy(key: string, q: string){
  const u = new URL(`https://api.giphy.com/v1/gifs/${q ? "search" : "trending"}`);
  u.searchParams.set("api_key", key); u.searchParams.set("limit", "24"); u.searchParams.set("rating", "g"); u.searchParams.set("lang", "es");
  if (q) u.searchParams.set("q", q);
  const r = await fetch(u);
  if (!r.ok) throw Object.assign(new Error(`GIPHY ${r.status}`), { status: r.status });
  const j = await r.json();
  return (j.data || []).map((g: any) => ({ id: g.id, title: g.title || "", url: g.images?.downsized_medium?.url || g.images?.original?.url, preview: g.images?.fixed_width_small?.url || g.images?.fixed_width?.url }))
    .filter((g: any) => g.url && g.preview);
}
// Qué versión del script de Drive está publicada (la 1 no tiene fotos del chat). Se recuerda un rato.
let scriptV: { url: string; v: number; at: number } | null = null;
const pausa = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
// v473: si Google no contesta (falla pasajera), se prueba una vez más y, si sigue sin contestar, se usa la última versión que
// se supo. Antes se tomaba como la 1 y salía «Falta actualizar el script…» aunque el script estuviera al día.
async function scriptVersion(url: string, secret: string){
  if (scriptV && scriptV.url === url && Date.now() - scriptV.at < (scriptV.v >= SCRIPT_V ? 30 * 60e3 : 30e3)) return scriptV.v;
  let v = 0;
  for (let i = 0; i < 2 && !v; i++){
    if (i) await pausa(1200);
    try { const j = JSON.parse(await (await fetch(`${url}?k=${encodeURIComponent(secret)}&v=1`, { redirect: "follow" })).text()); v = Number(j.version) || 1; } catch { /* sin respuesta o página de error de Google */ }
  }
  if (!v){
    if (scriptV?.url === url) return scriptV.v; // la última que se supo (no se guarda: la próxima vez se vuelve a preguntar)
    throw new Error(GOOGLE_PASAJERO);
  }
  scriptV = { url, v, at: Date.now() };
  return v;
}
// v473 · A veces Google devuelve una página de error en vez de la respuesta del script, y al rato anda (así falló el
// 9/12 el último paso de un documento del chat). Los pasos que se pueden repetir sin duplicar nada (terminar una subida,
// abrir una subida o una carpeta, leer, borrar) se reintentan solos hasta 3 veces; los que crean un archivo con los datos
// adentro (foto, sticker, boceto chico) no, para no guardarlo dos veces.
const GOOGLE_PASAJERO = "Google Drive no respondió (falla pasajera de Google): probá de nuevo en un momento.";
const SCRIPT_RETRY = new Set(["doc_done", "doc_session", "doc_folder", "video_done", "video_session", "video_folder", "boceto_done", "boceto_session",
  "adm_done", "adm_session", "adm_folder", "comercial_list", "comercial_file", "backup_copy", "backup_file", "trash", "banco_list", "banco_session", "banco_done"]);
async function scriptPost(c: any, body: Record<string, unknown>){
  const tries = SCRIPT_RETRY.has(String(body.kind)) ? 3 : 1;
  for (let i = 0; ; i++){
    let r: Response | null = null, t = "";
    try { r = await fetch(c.sticker_url, { method: "POST", redirect: "follow", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ k: c.sticker_secret, ...body }) }); t = await r.text(); }
    catch (e: any){ console.warn("[integraciones] script sin respuesta:", body.kind, e?.message); }
    if (r) try { return JSON.parse(t); } catch { /* página de error de Google */ }
    const why = scriptFail(t, r?.status || 0, String(body.kind));
    if (i + 1 >= tries || r?.status === 404 || /autorizar/.test(why)) throw new Error(why); // lo que no se arregla solo, no se reintenta
    await pausa(1500 * (i + 1));
  }
}
// Si el script falla, Google devuelve una página de error (en el idioma de la cuenta) en vez del JSON: se lee el motivo.
// El caso típico: el script usa algo nuevo (ej. UrlFetchApp para subir documentos) y nadie lo autorizó todavía.
// v473: se anota también el código y el título de la página, para saber qué pasó. Las fallas de Google (5xx, 429, sin
// respuesta o «no se puede abrir el archivo en este momento») son pasajeras: no avisan a Admin total como si el script
// estuviera mal. Lo demás (ej. la página para iniciar sesión, si el script dejó de ser público) sí avisa.
function scriptFail(html: string, status = 0, kind = ""){
  const why = (html.match(/Exception:\s*([^<]{0,400})/) || [])[1]?.replace(/&quot;/g, '"').trim() || "";
  const title = (html.match(/<title>([^<]{0,120})/i) || [])[1]?.trim() || "";
  console.error("[integraciones] script:", kind, status, why || title || html.slice(0, 120).replace(/\s+/g, " "));
  if (/permiss|permis|autoriz|authoriz/i.test(why)) return "Falta autorizar el script de Google Drive: Admin total lo abre en script.google.com, toca Ejecutar una vez y da Permitir.";
  if (status === 404 || /no se encontr|not found|script function/i.test(why + " " + title)) return "El script de Drive no respondió bien";
  if (!status || status >= 500 || status === 429 || /no se puede abrir|unable to open|try again|vuelve a intentarlo|temporar/i.test(title + " " + html.slice(0, 3000))) return GOOGLE_PASAJERO;
  return "El script de Drive no respondió bien";
}
async function scriptList(url: string, secret: string){
  const r = await fetch(`${url}?k=${encodeURIComponent(secret)}`, { redirect: "follow" });
  const t = await r.text(); let j: any; try { j = JSON.parse(t); } catch { throw new Error("El script no respondió bien: revisá que esté publicado como Aplicación web con acceso para Cualquier usuario"); }
  if (!j.ok) throw new Error(j.error === "no autorizado" ? "El script tiene otra clave: copiá de nuevo el script desde la app y volvé a publicarlo" : (j.error || "sin respuesta"));
  return j.stickers;
}

// ---------- Tendencias: campañas, packaging, punto de venta y redes (tendencias.ts arma los grupos) ----------
// Se guarda en app_state (cache:trends:<área>) y se renueva cada 3 horas. Las traducciones y fotos ya buscadas se reutilizan.
async function tendencias(area: string, force: boolean){
  const key = `cache:trends:${area}`;
  const { data: rows } = await db.from("app_state").select("key, data").in("key", ["cache:trends:dg", "cache:trends:cm", "cache:trends:ideas", "s:APP_FLAGS"]);
  const row = (rows || []).find((r: any) => r.key === key), prev = row?.data;
  // Tableros de Pinterest de la galería: los que eligió Admin total (APP_FLAGS.pinboards) o los de referencia.
  const flags = (rows || []).find((r: any) => r.key === "s:APP_FLAGS")?.data || {};
  const boards = (Array.isArray(flags.pinboards) ? flags.pinboards : []).filter((b: any) => typeof b === "string" && /^[^/\s]{1,60}\/[^/\s]{1,100}$/.test(b)).slice(0, 8);
  if (prev?.groups && prev.v === 6 && !force && Date.now() - (prev.at || 0) < 3 * 3600e3) return prev.groups;
  const known = new Map<string, any>();
  (rows || []).filter((r: any) => r.key.startsWith("cache:")).forEach((r: any) => (r.data?.groups || []).forEach((g: any) => (g.items || []).forEach((i: any) => known.set(i.u, i))));
  // CM y Diseño ven cosas distintas: no se repite lo que ya muestra la otra área.
  const other = area === "dg" ? "cache:trends:cm" : area === "cm" ? "cache:trends:dg" : "";
  const exclude = ((rows || []).find((r: any) => r.key === other)?.data?.groups || []).flatMap((g: any) => (g.items || []).map((i: any) => i.u));
  const { groups } = await armar(area, known, { exclude, ...(boards.length ? { boards } : {}) });
  if (groups.some((g) => g.items.length)){
    const data = { v: 6, at: Date.now(), groups };
    if (row) await db.from("app_state").update({ data, updated_at: new Date().toISOString() }).eq("key", key);
    else await db.from("app_state").insert({ key, data });
    return groups;
  }
  return prev?.v >= 2 ? prev.groups : [];
}

// ---------- Noticias: se guardan en app_state (cache:news) y se renuevan cada 3 horas; lo encontrado se va juntando ----------
async function noticias(force: boolean){
  const { data: row } = await db.from("app_state").select("data").eq("key", "cache:news").maybeSingle();
  const prev = row?.data?.v === 1 ? row.data : null;
  if (prev?.items && !force && Date.now() - (prev.at || 0) < 3 * 3600e3) return prev;
  const nuevas = await buscarNoticias();
  const data = { v: 1, at: Date.now(), items: juntarNoticias(prev?.items || [], nuevas) };
  if (row) await db.from("app_state").update({ data, updated_at: new Date().toISOString() }).eq("key", "cache:news");
  else await db.from("app_state").insert({ key: "cache:news", data });
  return data;
}

// ---------- Comercial: las ofertas de Superseis, Stock y Delimarket (Excel de las carpetas de ofertas en Drive) ----------
// Cada carpeta (FUENTES en comercial.ts) es una categoría: quincenales, fin de semana, Express e Imbatibles; Express e Imbatibles
// son compartidas entre Superseis y Stock y la marca sale del nombre. Se guarda en app_state (s:COMERCIAL), una entrada por archivo
// con su marca y categoría. Las quincenas quedan aunque después se borren de Drive (memoria del mes); de las otras categorías se
// guardan los últimos 2 meses. Lo que parece de una categoría pero no se puede asegurar queda en “pendientes de revisión”.
// Productos que aparecen de más cuando se vuelve a leer un Excel que ya estaba (mismo código + nombre, contando repetidos).
const claveProducto = (i: any) => `${i.cod || ""}|${i.desc || ""}`;
function productosNuevos(antes: any[] = [], despues: any[] = []){
  const cont = new Map<string, number>();
  for (const sh of antes) for (const i of sh.items || []){ const k = claveProducto(i); cont.set(k, (cont.get(k) || 0) + 1); }
  const keys: string[] = [];
  for (const sh of despues) for (const i of sh.items || []){ const k = claveProducto(i), n = cont.get(k) || 0; if (n > 0) cont.set(k, n - 1); else keys.push(k); }
  return keys;
}
const COM_LEER = 40; // archivos que se leen por vez (el resto, en la próxima revisión)
const COM_DIAS: Record<string, number> = { quincenal: 120, otras: 60 }; // no se leen ofertas que terminaron hace más de esto (las carpetas guardan años de historia)
// Por el nombre o por el tipo de archivo: a veces el Excel se sube sin «.xlsx» en el nombre (ej.: "FDS S6 23/10/2026 AL 25/10/2026.").
const MIME_PLANILLA = /^application\/(vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet|vnd\.ms-excel(\.sheet\.macroenabled\.12)?|vnd\.google-apps\.spreadsheet)$/i;
const esPlanilla = (f: any) => /\.xlsx?$|\.xlsm$/i.test(f.name) || MIME_PLANILLA.test(f.mime || "");
const ARCHIVADAS = /ANTERIOR|HISTORIC|VIEJ|ARCHIV/i; // subcarpetas con ofertas viejas: no se leen
// Baja el Excel directo de Drive (las carpetas de ofertas se comparten con el link): es mucho más rápido que pasar por el script.
// Si Drive no lo entrega (permisos, planilla de Google…), se pide al script de Drive como antes.
async function bajarOfertas(c: any, f: any): Promise<Uint8Array | { error: string }> {
  try {
    const u = f.mime === "application/vnd.google-apps.spreadsheet" ? `https://docs.google.com/spreadsheets/d/${encodeURIComponent(f.id)}/export?format=xlsx` : `https://drive.google.com/uc?export=download&id=${encodeURIComponent(f.id)}`;
    const r = await fetch(u, { redirect: "follow", signal: AbortSignal.timeout(20000) });
    if (r.ok){ const b = new Uint8Array(await r.arrayBuffer()); if (b.length > 4 && ((b[0] === 0x50 && b[1] === 0x4B) || (b[0] === 0xD0 && b[1] === 0xCF))) return b; } // Excel (zip) o Excel viejo
  } catch { /* se prueba con el script */ }
  const j = await scriptPost(c, { kind: "comercial_file", id: f.id }).catch((e: any) => ({ ok: false, error: e.message }));
  if (!j.ok || !j.b64) return { error: j.error || "sin respuesta" };
  const bin = atob(j.b64), bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
// Corre las tareas de a varias por vez.
async function deAVarios<T>(items: T[], n: number, fn: (x: T) => Promise<void>){
  let i = 0; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) await fn(items[i++]); }));
}

async function comercialSync(c: any, minAge: number){
  if (!c?.sticker_url) return { ok: false, nokey: true, error: "Falta conectar Google Drive (Configuración → Integraciones)." };
  const sv = await scriptVersion(c.sticker_url, c.sticker_secret);
  if (sv < 4) return { ok: false, old: true, error: "Falta actualizar el script de Google Drive para leer las ofertas: Admin total lo hace en Configuración → Integraciones." };
  // Con el script 7 se leen todas menos «MKT - FOLLETOS» (no la tiene en su lista y la rechaza); con el de antes, ninguna.
  const fuentes = sv >= 8 ? FUENTES : sv >= 7 ? FUENTES.filter((fu) => fu.id !== FOLLETOS_ID) : [];
  for (let intento = 0; intento < 2; intento++){
    const { data: row } = await db.from("app_state").select("data, version").eq("key", "s:COMERCIAL").maybeSingle();
    const prev = row?.data || {};
    // v433 · Ofertas especiales (ej.: Especial Navidad de Superseis y Stock): Excel que Comercial manda aparte, cargados en
    // s:COM_ESP_RAW ([{ name, b64, tema }]). Se leen con el mismo lector, quedan guardados aparte (cat "especial") y el Excel
    // original va a la carpeta de respaldos de Drive. Si hay alguno esperando, se lee aunque se haya revisado hace poco.
    const { data: rawRow } = await db.from("app_state").select("data").eq("key", "s:COM_ESP_RAW").maybeSingle();
    const espRaw: any[] = Array.isArray(rawRow?.data) ? rawRow.data.filter((x: any) => x && ((x.name && x.b64) || x.gz)) : []; // b64: el Excel · gz: ya leídas (JSON comprimido)
    if (!espRaw.length && prev.syncedAt && Date.now() - Date.parse(prev.syncedAt) < minAge) return { ok: true, skipped: true };
    const now = new Date().toISOString(), hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Asuncion" }).format(new Date());
    const dia = (dias: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Asuncion" }).format(new Date(Date.now() - dias * 864e5));
    const limites: Record<string, string> = { quincenal: dia(COM_DIAS.quincenal), otras: dia(COM_DIAS.otras) }, limiteDe = (cat: string) => limites[cat] || limites.otras;
    const reciente = (f: any) => Date.parse(f.modified) > Date.now() - 60 * 864e5;
    const files: Record<string, any> = { ...(prev.files || {}) }, src: Record<string, any> = {}, pending: any[] = [], vistos = new Set<string>();
    // Excel que ya se intentaron leer y no se pudo: no se vuelven a bajar hasta que los cambien en Drive.
    const malos = new Map((prev.pending || []).filter((x: any) => x.read && x.v === PARSE_V).map((x: any) => [x.id, x]));
    let nuevos = 0, errores = 0, agregados = 0, faltan = 0, n = 0;
    // Las carpetas se leen todas a la vez.
    const listar = (fu: any) => scriptPost(c, sv >= 7 ? { kind: "comercial_list", folder: fu.id } : { kind: "comercial_list" }).catch((e: any) => ({ ok: false, error: e.message }));
    const listas: any[] = await Promise.all(fuentes.map(listar));
    // La que falló se prueba otra vez, sola (el script de Google a veces no responde bien cuando le llegan varios pedidos juntos).
    for (let k = 0; k < fuentes.length; k++) if (!listas[k].ok) listas[k] = await listar(fuentes[k]);
    const cands: any[] = [], recon: any[] = [];
    fuentes.forEach((fu, k) => {
      const l: any = listas[k];
      // Si no se puede abrir una carpeta, se avisa en la app (no se toma como vacía) y lo de esa carpeta queda como estaba.
      if (!l.ok){ src[fu.id] = { at: now, err: String(l.error || "No se pudo leer la carpeta").slice(0, 200) }; return; }
      src[fu.id] = { at: now, ok: true, name: l.folder || "", n: 0 };
      for (const f of (l.files || []).filter(esPlanilla)){
        if (ARCHIVADAS.test(f.path || "")) continue;
        const r = clasificar(f.name, fu);
        if (!r) continue; // otra dinámica, versión interna…
        const per: any = periodo(f.name, new Date(f.created || f.modified));
        const limite = limiteDe(r && !("pending" in r) ? r.cat : fu.cat);
        const pend = (reason: string, read = false) => { if (reciente(f) || (per.to && per.to >= limite)) pending.push({ id: f.id, name: f.name, path: f.path || "", src: fu.id, cat: fu.cat, brand: fu.brand || "", reason, modified: f.modified, ...(read ? { read, v: PARSE_V } : {}) }); };
        if ("pending" in r){ pend(r.pending); continue; }
        if (!per.from){ pend("No tiene las fechas de la oferta en el nombre (ej.: “17 AL 19-10”)."); continue; }
        recon.push({ f, fu, r, per, limite, pend });
      }
    });
    // Quincena con Excel “FINAL” (Stock): se usa ese y no el de “PUBLICADAS” de las mismas fechas. El PUBLICADAS se deja de leer
    // y se borra cuando la FINAL ya está leída (si la FINAL no se pudo leer, queda el PUBLICADAS, para no quedar sin ofertas).
    const quincena = (b: string, cat: string, p: any) => `${b}|${cat}|${p.from}|${p.to}`;
    const conFinal = new Set(recon.filter((x) => x.r.final).map((x) => quincena(x.r.brand, x.r.cat, x.per)));
    const finalLeida = (q: string) => (Object.values(files) as any[]).some((x) => x.final && x.v === PARSE_V && quincena(x.brand, x.cat, x) === q);
    const reemplazados = new Map<string, string>();
    for (const { f, fu, r, per, limite, pend } of recon){
      vistos.add(f.id); src[fu.id].n++; n++;
      const o = files[f.id], meta = { brand: r.brand, cat: r.cat, src: fu.id, path: f.path || "", ...(r.final ? { final: true } : {}) };
      const q = quincena(r.brand, r.cat, per);
      if (!r.final && conFinal.has(q)){ reemplazados.set(f.id, q); if (finalLeida(q)){ if (o) Object.assign(o, meta, { inDrive: true }); continue; } }
      if (o && o.modified === f.modified && o.v === PARSE_V){ Object.assign(o, meta, { inDrive: true }); continue; }
      if (!o && per.to < limite) continue; // oferta vieja que nunca se leyó: no hace falta
      const malo: any = malos.get(f.id); if (!o && malo?.modified === f.modified){ pend(malo.reason, true); continue; }
      cands.push({ f, o, meta, per, pend });
    }
    // Primero lo vigente y lo que viene (por fecha de inicio), después lo que ya terminó (lo más reciente primero).
    const vale = (x: any) => x.per.to >= hoy;
    cands.sort((a, b) => (vale(b) ? 1 : 0) - (vale(a) ? 1 : 0) || (vale(a) ? a.per.from.localeCompare(b.per.from) : b.per.to.localeCompare(a.per.to)));
    const aLeer = cands.slice(0, COM_LEER);
    for (const x of cands.slice(COM_LEER)){ faltan++; if (x.o) x.o.inDrive = true; }
    // Los Excel se bajan y se leen de a 6 por vez.
    await deAVarios(aLeer, 6, async ({ f, o, meta, per, pend }) => {
      const bytes = await bajarOfertas(c, f);
      if (!(bytes instanceof Uint8Array)){ errores++; pend(`No se pudo bajar el archivo de Drive (${bytes.error}).`); if (o) o.inDrive = true; return; }
      let p; try { p = parseOfertas(bytes); } catch { errores++; pend("No se pudo abrir el Excel.", true); return; }
      if (!p.count){ pend("No se encontraron las columnas de producto y precio de oferta en el Excel.", true); return; }
      const fresh: any = { id: f.id, name: f.name, ...meta, ...per, folleto: p.folleto, title: p.title,
        modified: f.modified, v: PARSE_V, inDrive: true, n: p.count, at: now, sheets: p.sheets };
      // Si el Excel ya estaba y ahora trae productos de más, queda anotado cuántos y cuáles (la app avisa “Se sumaron N productos más”).
      // Solo si se leyó con el mismo lector: si cambió el lector, la diferencia no es de productos nuevos (queda el aviso de antes).
      if (o && o.v === PARSE_V){
        const keys = productosNuevos(o.sheets, p.sheets);
        if (keys.length){ fresh.added = { n: keys.length, at: now, keys: keys.slice(0, 300) }; agregados += keys.length; }
        else if (o.added) fresh.added = o.added;
      } else if (o?.added) fresh.added = o.added;
      if (o?.backup) fresh.backup = o.backup;
      files[f.id] = fresh;
      nuevos++;
    });
    // Lo que ya no está en su carpeta (solo si esa carpeta se pudo leer): queda guardado y la app avisa que el original ya no está.
    for (const x of Object.values(files) as any[]){
      if (!x.cat) Object.assign(x, { cat: "quincenal", brand: x.brand || "Superseis", src: VIEJA_S6_ID }); // las de antes: quincenales de Superseis
      if (src[x.src]?.ok && !vistos.has(x.id)) x.inDrive = false;
      if (x.light) delete x.light;
    }
    for (const [id, q] of reemplazados) if (finalLeida(q)) delete files[id];
    // Quincenales de Superseis y Stock: SOLO los FINAL de «MKT - FOLLETOS». Todo lo demás guardado (de las carpetas de antes o
    // que no es FINAL) se borra, aunque esté vigente.
    for (const [id, x] of Object.entries(files) as [string, any][]) if (x.cat === "quincenal" && (x.brand === "Superseis" || x.brand === "Stock") && (x.src !== FOLLETOS_ID || !x.final)) delete files[id];
    // Un FINAL guardado que ya no está en Drive (ej. lo movieron a «MKT - FOLLETOS», queda con otro id) se borra cuando el FINAL
    // de esa quincena que sí está en Drive ya se leyó: así no quedan dos versiones de la misma quincena.
    const finalEnDrive = new Set((Object.values(files) as any[]).filter((x) => x.final && x.inDrive && x.v === PARSE_V).map((x) => quincena(x.brand, x.cat, x)));
    for (const [id, x] of Object.entries(files) as [string, any][]) if (x.cat === "quincenal" && !x.inDrive && finalEnDrive.has(quincena(x.brand, x.cat, x))) delete files[id];
    // Las quincenas quedan completas siempre; de fin de semana, Express e Imbatibles, los últimos 2 meses.
    for (const [id, x] of Object.entries(files) as [string, any][]) if (x.cat !== "quincenal" && x.cat !== "especial" && x.to && x.to < limiteDe(x.cat)) delete files[id]; // v433: las especiales quedan, como las quincenas
    // v433 · Ofertas especiales: se leen, se guardan aparte y el Excel original va a la carpeta de respaldos de Drive.
    let especiales = 0;
    for (const e of espRaw.filter((x: any) => x.gz)){ // ofertas ya leídas (las carga Claude desde los Excel que mandaron por el chat): el respaldo lo hace la revisión de abajo
      try {
        const gz = atob(String(e.gz)), zb = new Uint8Array(gz.length); for (let i = 0; i < gz.length; i++) zb[i] = gz.charCodeAt(i);
        const m: any = JSON.parse(await new Response(new Blob([zb]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
        for (const [id, x] of Object.entries(m || {}) as [string, any][]){
          if (!x || x.cat !== "especial" || !Array.isArray(x.sheets) || !x.from || !x.to || !/^esp-/.test(id)) continue;
          files[id] = { ...x, id, inDrive: false, manual: true, at: now, modified: now, ...(files[id]?.backup ? { backup: files[id].backup } : {}) }; especiales++;
        }
      } catch { /* no se pudo leer: se deja de lado */ }
    }
    for (const e of espRaw.filter((x: any) => !x.gz)){
      try {
        const bin = atob(String(e.b64)), bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const p = parseOfertas(bytes), per: any = periodo(String(e.name), new Date()), brand = marcaDe(String(e.name));
        if (!p.count || !per.from || !per.to || !["Superseis", "Stock", "Delimarket"].includes(brand)) continue;
        const tema = String(e.tema || "Navidad").slice(0, 40), id = `esp-${brand}-${per.from}-${per.to}`.toLowerCase(), o = files[id];
        const x: any = { id, name: String(e.name).slice(0, 200), brand, cat: "especial", tema, src: "especial", path: `Especial ${tema}`, ...per, folleto: p.folleto, title: p.title,
          modified: now, v: PARSE_V, inDrive: false, manual: true, n: p.count, at: now, sheets: p.sheets };
        if (o && o.v === PARSE_V){ const keys = productosNuevos(o.sheets, p.sheets); if (keys.length) x.added = { n: keys.length, at: now, keys: keys.slice(0, 300) }; }
        if (sv >= 5) try { const j = await scriptPost(c, { kind: "backup_file", name: nombreOfertas(x) + ".xlsx", ym: per.from.slice(0, 7), data: String(e.b64) }); if (j.ok && j.url) x.backup = { at: now, id: j.id, url: j.url }; } catch { /* queda sin respaldo: se reintenta abajo en la próxima revisión */ }
        if (!x.backup && o?.backup) x.backup = o.backup;
        files[id] = x; especiales++;
      } catch { /* Excel que no se pudo leer: se deja de lado */ }
    }
    // Respaldo en Drive de las quincenales de Superseis (como antes): el día que empieza la oferta (o después), una sola vez por archivo.
    let respaldos = 0;
    const canBackup = sv >= 5;
    if (canBackup) for (const x of Object.values(files) as any[]){
      if (x.backup?.url || !x.from || !(x.cat === "especial" || (x.cat === "quincenal" && x.brand === "Superseis" && x.from <= hoy))) continue; // v433: + las especiales (si no se pudo al cargarlas)
      const name = nombreOfertas(x) + ".xlsx", ym = x.from.slice(0, 7);
      try {
        const j = x.inDrive ? await scriptPost(c, { kind: "backup_copy", id: x.id, name, ym }) : await scriptPost(c, { kind: "backup_file", name, ym, data: excelOfertas(x) });
        if (j.ok && j.url){ x.backup = { at: now, id: j.id, url: j.url }; respaldos++; }
      } catch { /* se reintenta en la próxima revisión */ }
    }
    // Carpetas que todavía no se leen porque falta actualizar el script de Drive.
    for (const fu of FUENTES) if (!src[fu.id]) src[fu.id] = { at: now, old: true };
    const data = { v: 1, updated: nuevos || respaldos || especiales || !prev.updated ? now : prev.updated, syncedAt: now, backupScript: canBackup, scriptV: sv, files, src, pending: pending.slice(0, 80) };
    const res = { ok: true, nuevos, agregados, errores, respaldos, especiales, n, faltan, pendientes: pending.length, carpetasConError: Object.values(src).filter((x: any) => x.err).length, scriptViejo: sv < 8 }; // las ofertas necesitan la 8 (la 9 es para los bocetos grandes)
    const listo = async () => { if (espRaw.length) await db.from("app_state").delete().eq("key", "s:COM_ESP_RAW"); return res; }; // v433: ya quedaron guardadas
    if (!row){ const { error } = await db.from("app_state").insert({ key: "s:COMERCIAL", data }); if (!error) return await listo(); continue; }
    const { data: up } = await db.from("app_state").update({ data, version: row.version + 1, updated_at: now }).eq("key", "s:COMERCIAL").eq("version", row.version).select("version");
    if (up && up.length) return await listo();
  }
  return { ok: false, error: "Se estaba actualizando al mismo tiempo: probá de nuevo." };
}

// v511 · Banco de Imágenes: la lista de carpetas y fotos de Drive queda en s:BANCO_DRIVE (la app la lee; no la guarda).
async function bancoGuardar(c: any): Promise<any> {
  const j = await scriptPost(c, { kind: "banco_list" });
  if (!j?.ok || !Array.isArray(j.folders) || !Array.isArray(j.files)) return { ok: false, error: j?.error || "No se pudo leer la carpeta de Drive" };
  const data = { at: new Date().toISOString(), folders: j.folders, files: j.files };
  for (let i = 0; i < 4; i++){
    const { data: row } = await db.from("app_state").select("version").eq("key", "s:BANCO_DRIVE").maybeSingle();
    if (!row){ const { error } = await db.from("app_state").insert({ key: "s:BANCO_DRIVE", data }); if (!error) return { ok: true, drive: data }; continue; }
    const { data: up } = await db.from("app_state").update({ data, version: row.version + 1, updated_at: data.at }).eq("key", "s:BANCO_DRIVE").eq("version", row.version).select("version");
    if (up && up.length) return { ok: true, drive: data };
  }
  return { ok: true, drive: data }; // se leyó bien aunque no se pudo guardar: la app la usa igual
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "Método no permitido" }, 405);
  let b: any; try { b = await req.json(); } catch { return json({ ok: false, error: "Pedido inválido" }, 400); }
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = await db.auth.getUser(token);
  const { data: m } = u?.user ? await db.from("members").select("person_id, role, active").eq("user_id", u.user.id).maybeSingle() : { data: null };
  // Comercial sin sesión: lo usa la rutina diaria. Solo actualiza (no devuelve ofertas) y como mucho cada 20 minutos.
  if (b?.action === "comercial_sync" && !m?.active){
    try { return json(await comercialSync(await cfg(), 20 * 60e3)); } catch (e: any){ return json({ ok: false, error: e.message || "No se pudo leer" }); }
  }
  if (!u?.user) return json({ ok: false, error: "Iniciá sesión en la app" }, 401);
  if (!m || !m.active) return json({ ok: false, error: "Sin acceso" }, 403);
  if (m.role === "Revisor") return json({ ok: false, error: "El usuario de revisión no tiene acceso a esto." }, 403); // solo Mensajes de las cuentas
  // v520 · Pasantía (usuario compartido para cargar las fotos que faltan): solo el Banco de Imágenes y actualizar las ofertas de Comercial.
  if (m.role === "Pasantía" && !["diag", "comercial_sync", "banco_list", "banco_session", "banco_done"].includes(String(b?.action || ""))) return json({ ok: false, error: "Tu usuario es solo para el Banco de Imágenes y Comercial." }, 403);
  const admin = m.role === "Admin total";
  const c = await cfg();
  try {
    switch (b.action){
      // Diagnóstico de la app (ej. qué entrega el navegador al pegar una captura): queda solo en el registro de la función.
      case "diag":
        console.log("DIAG", m.person_id, String(b.kind || "").slice(0, 30), JSON.stringify(b.info ?? null).slice(0, 2500));
        return json({ ok: true });
      case "status":
        if (!admin) return json({ ok: false, error: "Solo Admin total" }, 403);
        return json({ ok: true, giphy: !!c.giphy_key, stickers: !!c.sticker_url, scriptV: c.sticker_url ? await scriptVersion(c.sticker_url, c.sticker_secret).catch(() => -1) : 0, scriptNeed: SCRIPT_V });
      case "set_giphy": {
        if (!admin) return json({ ok: false, error: "Solo Admin total" }, 403);
        const key = String(b.key || "").trim();
        if (!key){ await db.from("integration_config").update({ giphy_key: null, updated_at: new Date().toISOString() }).eq("id", 1); return json({ ok: true }); }
        if (!/^[A-Za-z0-9]{20,64}$/.test(key)) return json({ ok: false, error: "Esa no parece una clave de GIPHY (son 32 letras y números)" });
        try { await giphy(key, ""); } catch (e: any){ return json({ ok: false, error: "GIPHY no aceptó esa clave. Revisá que la copiaste completa." }); }
        await db.from("integration_config").update({ giphy_key: key, updated_at: new Date().toISOString() }).eq("id", 1);
        return json({ ok: true });
      }
      case "script":
        if (!admin) return json({ ok: false, error: "Solo Admin total" }, 403);
        return json({ ok: true, script: scriptText(c.sticker_secret), v: SCRIPT_V });
      case "set_sticker_url": {
        if (!admin) return json({ ok: false, error: "Solo Admin total" }, 403);
        const url = String(b.url || "").trim();
        if (!url){ await db.from("integration_config").update({ sticker_url: null, updated_at: new Date().toISOString() }).eq("id", 1); return json({ ok: true }); }
        if (!SCRIPT_RE.test(url)) return json({ ok: false, error: "La URL tiene que ser la de la Aplicación web: https://script.google.com/macros/s/…/exec" });
        const list = await scriptList(url, c.sticker_secret);
        await db.from("integration_config").update({ sticker_url: url, updated_at: new Date().toISOString() }).eq("id", 1);
        scriptV = null;
        return json({ ok: true, count: list.length, scriptV: await scriptVersion(url, c.sticker_secret) });
      }
      case "gifs":
        if (!c.giphy_key) return json({ ok: false, nokey: true, error: "La búsqueda de GIFs no está conectada" });
        return json({ ok: true, gifs: await giphy(c.giphy_key, String(b.q || "").trim().slice(0, 60)) });
      case "tendencias": {
        const area = b.area === "cm" ? "cm" : b.area === "ideas" ? "ideas" : "dg";
        const groups = await tendencias(area, !!b.force && admin);
        return groups.some((g: any) => g.items.length) ? json({ ok: true, groups }) : json({ ok: false, error: "No se pudieron traer las novedades" });
      }
      case "noticias": {
        const n = await noticias(!!b.force && admin);
        return json({ ok: true, at: n.at, items: n.items });
      }
      case "stickers":
        if (!c.sticker_url) return json({ ok: false, nokey: true, error: "La biblioteca de stickers no está conectada" });
        return json({ ok: true, stickers: (await scriptList(c.sticker_url, c.sticker_secret)).map((s: any) => ({ ...s, url: thumb(s.id) })) });
      case "sticker_upload": {
        if (!c.sticker_url) return json({ ok: false, nokey: true, error: "La biblioteca de stickers no está conectada" });
        if (!TYPES.includes(b.type)) return json({ ok: false, error: "La imagen tiene que ser PNG, WEBP, GIF o JPG" });
        const size = Math.floor(String(b.data || "").length * 3 / 4);
        if (!size || size > MAX_BYTES) return json({ ok: false, error: "El sticker supera 400 KB" });
        const j = await scriptPost(c, { name: b.name, type: b.type, data: b.data, by: m.person_id });
        if (!j.ok) return json({ ok: false, error: j.error || "No se pudo guardar" });
        return json({ ok: true, sticker: { ...j.sticker, url: thumb(j.sticker.id) } });
      }
      // Imagen pegada en la hoja del pedido que llegó como link (copiada de una página, un documento, un correo o Canva): el
      // navegador no la puede bajar (la otra página no lo permite); la baja el servidor y se la devuelve a la app, que la
      // achica y la sube a Drive como siempre. Solo https a nombres de sitio (no a direcciones internas) y hasta 8 MB.
      case "fetch_image": {
        let u: URL; try { u = new URL(String(b.url || "")); } catch { return json({ ok: false, error: "Link inválido" }); }
        const h = u.hostname.toLowerCase();
        if (u.protocol !== "https:" || !h.includes(".") || /^[\d.]+$/.test(h) || h.includes(":") || /(^|\.)(localhost|local|internal|supabase\.co)$/.test(h)) return json({ ok: false, error: "Ese link no se puede bajar" });
        const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15000);
        try {
          const r = await fetch(u, { signal: ctl.signal, redirect: "follow", headers: { "User-Agent": "Mozilla/5.0 (RetailMKTHub)", "Accept": "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8" } });
          const type = (r.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
          if (!r.ok || !/^image\/(png|jpeg|webp|gif)$/.test(type)) return json({ ok: false, error: `No se pudo bajar la imagen (${r.status}${type ? " " + type : ""})` });
          const buf = new Uint8Array(await r.arrayBuffer());
          if (!buf.length || buf.length > 8 * 1048576) return json({ ok: false, error: "La imagen es muy pesada (más de 8 MB)" });
          let bin = ""; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
          return json({ ok: true, type, data: btoa(bin) });
        } catch { return json({ ok: false, error: "No se pudo bajar la imagen (tardó demasiado o el sitio no responde)" }); } finally { clearTimeout(t); }
      }
      // Fotos del chat: se guardan en Google Drive ("Fotos Retail MKT" → carpeta del mes), no en la base.
      case "chat_image": {
        if (!c.sticker_url) return json({ ok: false, nokey: true, error: "Las fotos del chat todavía no están conectadas: Admin total conecta el script de Google Drive en Configuración → Integraciones." });
        if (!TYPES.includes(b.type)) return json({ ok: false, error: "La foto tiene que ser JPG, PNG, WEBP o GIF" });
        const size = Math.floor(String(b.data || "").length * 3 / 4);
        if (!size || size > CHAT_MAX) return json({ ok: false, error: "La foto supera 4 MB" });
        if (await scriptVersion(c.sticker_url, c.sticker_secret) < 2) return json({ ok: false, old: true, error: "Falta actualizar el script de Google Drive para las fotos: Admin total lo hace en Configuración → Integraciones." });
        const ext = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" } as Record<string, string>)[b.type];
        const name = `${m.person_id}-${new Date().toISOString().slice(0, 19).replace(/[-:T]/g, "")}.${ext}`;
        const j = await scriptPost(c, { kind: "chat", name, type: b.type, data: b.data, by: m.person_id });
        if (!j.ok || !j.file?.id) return json({ ok: false, error: j.error || "No se pudo guardar la foto" });
        return json({ ok: true, id: j.file.id });
      }
      // Al eliminar un mensaje con foto, la foto va a la papelera de Drive (solo la puede borrar quien la subió).
      case "chat_image_delete": {
        const id = String(b.id || "");
        if (!c.sticker_url || !/^[\w-]{10,100}$/.test(id)) return json({ ok: false, error: "Foto inválida" });
        const j = await scriptPost(c, { kind: "trash", id, by: m.person_id });
        return json({ ok: !!j.ok, ...(j.ok ? {} : { error: j.error || "No se pudo borrar" }) });
      }
      // Bocetos de los pedidos: se guardan en Google Drive (carpeta de Bocetos → carpeta del mes), no en la base.
      case "boceto_upload": {
        if (!c.sticker_url) return json({ ok: false, nokey: true, error: "Google Drive todavía no está conectado: Admin total lo conecta en Configuración → Integraciones." });
        const size = Math.floor(String(b.data || "").length * 3 / 4);
        if (!size || size > BOCETO_MAX) return json({ ok: false, error: "El boceto supera 10 MB: subí una versión más liviana" });
        if (await scriptVersion(c.sticker_url, c.sticker_secret) < 3) return json({ ok: false, old: true, error: "Falta actualizar el script de Google Drive para los bocetos: Admin total lo hace en Configuración → Integraciones." });
        const type = /^[\w.+-]+\/[\w.+-]+$/.test(String(b.type || "")) ? String(b.type) : "application/octet-stream";
        const base = String(b.name || "boceto").replace(/[\\/:*?"<>|#%]+/g, "_").replace(/\s+/g, " ").trim().slice(-80) || "boceto";
        const job = String(b.job || "").replace(/[^\w-]+/g, "").slice(0, 20);
        const stamp = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Asuncion", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date()).replace(", ", " ").replace(":", "");
        const name = `${job ? job + " · " : ""}${stamp} · ${base}`; // ej.: D-117 · 2026-10-06 1530 · lookbook.jpg (hora de Paraguay)
        const j = await scriptPost(c, { kind: "boceto", name, type, data: b.data, by: m.person_id });
        if (!j.ok || !j.file?.id) return json({ ok: false, error: j.error || "No se pudo guardar el boceto" });
        return json({ ok: true, id: j.file.id, name: j.file.name, mime: j.file.mime, size: j.file.size });
      }
      // v345 · Bocetos grandes (hasta 100 MB, varios a la vez): el navegador sube el archivo directo a Drive.
      // Con el script 9, a la carpeta de Bocetos (carpeta del mes); con uno anterior (6 a 8), a Documentos: igual se ve en el pedido.
      case "boceto_session": case "boceto_done": {
        if (!c.sticker_url) return json({ ok: false, nokey: true, error: "Google Drive todavía no está conectado: Admin total lo conecta en Configuración → Integraciones." });
        const sv = await scriptVersion(c.sticker_url, c.sticker_secret);
        if (sv < 6) return json({ ok: false, old: true, error: "Falta actualizar el script de Google Drive para los bocetos: Admin total lo hace en Configuración → Integraciones." });
        const own = sv >= 9;
        if (b.action === "boceto_done"){
          const id = String(b.id || "");
          if (!/^[\w-]{10,100}$/.test(id)) return json({ ok: false, error: "Boceto inválido" });
          const j = await scriptPost(c, { kind: own ? "boceto_done" : "doc_done", id });
          return json(j.ok ? { ok: true, id, name: j.name, mime: j.mime, size: j.size, folder: own ? "bocetos" : "documentos" } : { ok: false, error: j.error || "No se pudo terminar la subida" });
        }
        const size = Number(b.size) || 0, type = /^[\w.+-]+\/[\w.+-]+$/.test(String(b.type || "")) ? String(b.type) : "application/octet-stream";
        if (!size || size > BOCETO_BIG) return json({ ok: false, error: "El boceto supera 100 MB: subí una versión más liviana" });
        const base = String(b.name || "boceto").replace(/[\\/:*?"<>|#%]+/g, "_").replace(/\s+/g, " ").trim().slice(-80) || "boceto";
        const job = String(b.job || "").replace(/[^\w-]+/g, "").slice(0, 20);
        const stamp = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Asuncion", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date()).replace(", ", " ").replace(":", "");
        const name = `${job ? job + " · " : ""}${stamp} · ${base}`;
        return json(await scriptPost(c, { kind: own ? "boceto_session" : "doc_session", name, type, size, origin: req.headers.get("origin") || "", by: m.person_id }));
      }
      // Comercial: "Actualizar" (cualquiera del equipo) o al abrir la página si hace rato que no se revisa.
      case "comercial_sync":
        return json(await comercialSync(c, b.force ? 15e3 : 30 * 60e3));
      // Videos editados y archivos de CM: carpeta del mes en Drive ("Videos y archivos CM"), subida directa y link para compartir.
      case "video_folder": case "video_session": case "video_done": {
        if (!admin && m.role !== "CM") return json({ ok: false, error: "Solo CM o Admin total" }, 403);
        if (!c.sticker_url) return json({ ok: false, nokey: true, error: "Falta conectar Google Drive (Configuración → Integraciones)." });
        if (await scriptVersion(c.sticker_url, c.sticker_secret) < 4) return json({ ok: false, old: true, error: "Falta actualizar el script de Google Drive para subir videos: Admin total lo hace en Configuración → Integraciones." });
        if (b.action === "video_folder") return json(await scriptPost(c, { kind: "video_folder" }));
        if (b.action === "video_done"){
          if (!/^[\w-]{10,100}$/.test(String(b.id || ""))) return json({ ok: false, error: "Video inválido" });
          return json(await scriptPost(c, { kind: "video_done", id: String(b.id) }));
        }
        // any: “Archivos de CM” (videos editados, fotos, PDF, Word… en su formato original), a la misma carpeta del mes.
        const size = Number(b.size) || 0, type = String(b.type || (b.any ? "application/octet-stream" : "")).slice(0, 120);
        if (!b.any && !/^video\//.test(type)) return json({ ok: false, error: "Elegí un archivo de video" });
        if (!/^[\w.+-]+\/[\w.+-]+$/.test(type)) return json({ ok: false, error: "Tipo de archivo inválido" });
        if (!size || size > 5 * 1024 ** 3) return json({ ok: false, error: b.any ? "El archivo supera 5 GB" : "El video supera 5 GB" });
        const name = String(b.name || "video").replace(/[\\/:*?"<>|#%]+/g, "_").slice(-140);
        return json(await scriptPost(c, { kind: "video_session", name, type, size, origin: req.headers.get("origin") || "", by: m.person_id }));
      }
      // Documentos del chat (cualquiera del equipo): PDF, fotos en alta, videos, Word, Excel… en su formato original,
      // directo a Drive ("Documentos Retail MKT" → carpeta del mes). El navegador sube el archivo a la dirección que abre Drive.
      case "doc_folder": case "doc_session": case "doc_done": {
        if (!c.sticker_url) return json({ ok: false, nokey: true, error: "Falta conectar Google Drive (Configuración → Integraciones)." });
        if (await scriptVersion(c.sticker_url, c.sticker_secret) < 6) return json({ ok: false, old: true, error: "Falta actualizar el script de Google Drive para los documentos del chat: Admin total lo hace en Configuración → Integraciones." });
        if (b.action === "doc_folder") return json(await scriptPost(c, { kind: "doc_folder" }));
        if (b.action === "doc_done"){
          if (!/^[\w-]{10,100}$/.test(String(b.id || ""))) return json({ ok: false, error: "Documento inválido" });
          return json(await scriptPost(c, { kind: "doc_done", id: String(b.id) }));
        }
        const size = Number(b.size) || 0, type = String(b.type || "application/octet-stream").slice(0, 120);
        if (!size || size > 5 * 1024 ** 3) return json({ ok: false, error: "El archivo supera 5 GB" });
        const name = String(b.name || "documento").replace(/[\\/:*?"<>|#%]+/g, "_").replace(/\s+/g, " ").trim().slice(-160) || "documento";
        return json(await scriptPost(c, { kind: "doc_session", name, type, size, origin: req.headers.get("origin") || "", by: m.person_id }));
      }
      // v466 · v469 · Lo de Administración de Marketing en Drive ("Administración de Marketing" → año → mes → Facturas o Fotos de evidencia; privada).
      case "adm_folder": case "adm_session": case "adm_done": case "fact_folder": case "fact_session": case "fact_done": {
        if (!["Admin total", "Admin", "Administración"].includes(m.role)) return json({ ok: false, error: "Solo Administración de Marketing, Admin y Admin total" }, 403);
        if (!c.sticker_url) return json({ ok: false, nokey: true, error: "Falta conectar Google Drive (Configuración → Integraciones)." });
        if (await scriptVersion(c.sticker_url, c.sticker_secret) < 11) return json({ ok: false, old: true, error: "Falta actualizar el script de Google Drive para guardar lo de Administración de Marketing: Admin total lo hace en Configuración → Integraciones." });
        const act = String(b.action).replace(/^fact_/, "adm_"), what = String(b.action).startsWith("fact_") ? "fact" : ["fact", "foto"].includes(String(b.what)) ? String(b.what) : "fact";
        const month = /^\d{4}-\d{2}$/.test(String(b.month || "")) ? String(b.month) : "";
        if (act === "adm_folder") return json(await scriptPost(c, { kind: "adm_folder", what, month }));
        if (act === "adm_done"){
          if (!/^[\w-]{10,100}$/.test(String(b.id || ""))) return json({ ok: false, error: "Archivo inválido" });
          return json(await scriptPost(c, { kind: "adm_done", id: String(b.id), desc: String(b.desc || "").slice(0, 500) }));
        }
        const size = Number(b.size) || 0, type = String(b.type || "application/octet-stream").slice(0, 120);
        if (!/^[\w.+-]+\/[\w.+-]+$/.test(type)) return json({ ok: false, error: "Tipo de archivo inválido" });
        if (!size || size > 50 * 1024 * 1024) return json({ ok: false, error: "El archivo supera 50 MB" });
        const name = String(b.name || "archivo").replace(/[\\/:*?"<>|#%]+/g, "_").replace(/\s+/g, " ").trim().slice(-160) || "archivo";
        return json(await scriptPost(c, { kind: "adm_session", what, name, type, size, month, origin: req.headers.get("origin") || "", by: m.person_id }));
      }
      case "banco_list": case "banco_session": case "banco_done": {
        if (!c.sticker_url) return json({ ok: false, nokey: true, error: "Falta conectar Google Drive (Configuración → Integraciones)." });
        if (await scriptVersion(c.sticker_url, c.sticker_secret) < 12) return json({ ok: false, old: true, error: "Falta actualizar el script de Google Drive para el Banco de Imágenes: Admin total lo hace en Configuración → Integraciones." });
        if (b.action === "banco_list"){
          // Lo último guardado, si es de hace menos de 10 minutos (o de 1 minuto, si alguien tocó «Actualizar»).
          const { data: row } = await db.from("app_state").select("data").eq("key", "s:BANCO_DRIVE").maybeSingle();
          const at = Date.parse(row?.data?.at || "") || 0;
          if (row?.data?.files && Date.now() - at < (b.force ? 60e3 : 10 * 60e3)) return json({ ok: true, drive: row.data, cached: true });
          return json(await bancoGuardar(c));
        }
        if (["Admin", "TV"].includes(m.role)) return json({ ok: false, error: "Tu usuario es solo para ver." }, 403);
        if (b.action === "banco_done"){
          if (!/^[\w-]{10,100}$/.test(String(b.id || ""))) return json({ ok: false, error: "Foto inválida" });
          const j = await scriptPost(c, { kind: "banco_done", id: String(b.id) });
          if (!j?.ok) return json(j);
          const g = await bancoGuardar(c).catch(() => null);
          return json({ ...j, ...(g?.ok ? { drive: g.drive } : {}) });
        }
        const folder = String(b.folder || ""), size = Number(b.size) || 0, type = String(b.type || "").slice(0, 60);
        if (!/^[\w-]{10,100}$/.test(folder)) return json({ ok: false, error: "Carpeta inválida" });
        if (!/^image\/[\w.+-]+$/.test(type)) return json({ ok: false, error: "Tiene que ser una foto" });
        if (!size || size > 50 * 1024 * 1024) return json({ ok: false, error: "La foto supera 50 MB" });
        const name = String(b.name || "producto").replace(/[\\/:*?"<>|#%]+/g, "_").replace(/\s+/g, " ").trim().slice(-160) || "producto";
        return json(await scriptPost(c, { kind: "banco_session", folder, name, type, size, origin: req.headers.get("origin") || "", by: m.person_id }));
      }
      case "boceto_delete": {
        const id = String(b.id || "");
        if (!c.sticker_url || !/^[\w-]{10,100}$/.test(id)) return json({ ok: false, error: "Boceto inválido" });
        const j = await scriptPost(c, { kind: "trash", id, by: m.person_id, admin });
        return json({ ok: !!j.ok, ...(j.ok ? {} : { error: j.error || "No se pudo borrar" }) });
      }
      // TEMPORAL (para probar el chat): Admin total, en "ver como", envía un mensaje en nombre de otra persona.
      // Queda marcado con via = quién lo envió de verdad, y la app lo muestra como prueba.
      case "preview_send": {
        if (!admin) return json({ ok: false, error: "Solo Admin total" }, 403);
        const as = String(b.as || ""), to = String(b.to || ""), msg = b.msg || {};
        const people: any[] = (await db.from("app_state").select("data").eq("key", "s:PEOPLE").maybeSingle()).data?.data || [];
        const asP = people.find((p) => p.id === as && p.active !== false);
        if (!asP || as === m.person_id) return json({ ok: false, error: "Persona inválida" });
        const text = String(msg.text || "").slice(0, 4000), gif = /^https:\/\//.test(msg.gif || "") ? msg.gif : undefined, stk = typeof msg.stk === "string" ? msg.stk.slice(0, 120) : undefined;
        if (!text && !gif && !stk) return json({ ok: false, error: "Mensaje vacío" });
        const now = new Date();
        const nm = { id: "pv" + now.getTime().toString(36), from: as, text, ...(gif ? { gif } : {}), ...(stk ? { stk } : {}), ts: now.toISOString(),
          date: now.toISOString().slice(0, 10), time: new Intl.DateTimeFormat("es-PY", { timeZone: "America/Asuncion", hour: "2-digit", minute: "2-digit", hour12: false }).format(now), read: false, re: {}, via: m.person_id };
        let key: string, init: any;
        if (to.startsWith("p:")){
          const other = to.slice(2); if (!people.some((p) => p.id === other) || other === as) return json({ ok: false, error: "Destino inválido" });
          const [x, y] = [as, other].sort(); key = `thread:dm-${x}-${y}`; init = { id: `dm-${x}-${y}`, dm: true, topic: "Chat", prio: "Normal", a: as, b: other, msgs: [] };
        } else if (to.startsWith("g:")){
          const gid = to.slice(2), groups: any[] = (await db.from("app_state").select("data").eq("key", "s:CHAT_GROUPS").maybeSingle()).data?.data || [];
          const g = groups.find((x) => x.id === gid);
          if (!g || g.archived || !(g.all || (g.members || []).includes(as) || (g.roles || []).includes(asP.role))) return json({ ok: false, error: "Esa persona no está en el grupo" });
          key = `chat:${gid}`; init = { id: gid, msgs: [], seen: {} };
        } else return json({ ok: false, error: "Destino inválido" });
        for (let i = 0; i < 4; i++){
          const { data: row } = await db.from("app_state").select("data, version").eq("key", key).maybeSingle();
          if (!row){ const { error } = await db.from("app_state").insert({ key, data: { ...init, msgs: [nm] } }); if (!error) return json({ ok: true, msg: nm }); continue; }
          const data = { ...row.data, msgs: [...(row.data.msgs || []), nm] };
          const { data: up } = await db.from("app_state").update({ data, version: row.version + 1, updated_at: new Date().toISOString() }).eq("key", key).eq("version", row.version).select("version");
          if (up && up.length) return json({ ok: true, msg: nm });
        }
        return json({ ok: false, error: "No se pudo guardar, probá de nuevo" });
      }
    }
    return json({ ok: false, error: "Acción desconocida" }, 400);
  } catch (e: any){
    console.error("[integraciones]", b.action, e?.message);
    return json({ ok: false, error: e?.message || "No se pudo completar" });
  }
});
