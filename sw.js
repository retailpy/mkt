// Retail MKT Hub · service worker: la app abre aunque no haya internet (muestra lo último que se cargó).
const CACHE = "mkthub-v536";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./logo.png", "./logo-wide.png", "./marcas2.png", "./marcas2-claro.png", "./config.js", "./sync.js", "./vendor/supabase.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Los datos en vivo (clima, API) nunca salen del caché.
  if (url.hostname.includes("open-meteo") || url.hostname.endsWith(".supabase.co") || url.pathname.startsWith("/api/")) return;
  // El código propio (config.js, sync.js): primero internet, para no quedar con una versión vieja.
  if (url.origin === location.origin && url.pathname.endsWith(".js") && !url.pathname.includes("/vendor/")){ e.respondWith(fetch(req).then(r => { if (r.ok){ const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; }).catch(() => caches.match(req))); return; }
  // La página: primero internet (para tener siempre la última versión); si no hay, la guardada.
  // Solo se guardan las respuestas buenas (un error del servidor nunca reemplaza a la versión que anda).
  // Otras páginas del sitio (por ejemplo la política de privacidad) van directo, sin guardarse como si fueran la app.
  if (req.mode === "navigate" && !/\/(index\.html)?$/.test(url.pathname)) return;
  if (req.mode === "navigate"){ e.respondWith(fetch(req).then(r => { if (r.ok){ const cp = r.clone(); caches.open(CACHE).then(c => c.put("./index.html", cp)); } return r; }).catch(() => caches.match("./index.html"))); return; }
  // Fotos y videos de afuera (fotos del chat en Drive, Instagram, GIFs, Pinterest…): directo de internet, sin guardarlos
  // acá, así no se acumulan en el celular (el navegador los maneja con su propio caché, que se limpia solo).
  if (url.origin !== location.origin && !/(^|\.)(cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(url.hostname)) return;
  // Íconos, fuentes y librerías: lo guardado primero, y se actualiza por detrás.
  e.respondWith(caches.match(req).then(hit => { const net = fetch(req).then(r => { if (r.ok || r.type === "opaque"){ const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; }).catch(() => hit); return hit || net; }));
});

// Notificaciones push del Chat Retail MKT y de trabajos nuevos o correcciones (llegan aunque la app esté cerrada).
// v531 · En iPhone, iPad y Mac (Safari), y en Firefox, cada aviso que llega se muestra siempre, aunque la app esté abierta:
// si uno no se muestra, Apple da por hecho que la app manda avisos “mudos” y le corta los avisos (a Alyssa le dejaban de
// llegar los de CM y Diseño gráfico). En Chrome (Android y compu) se sigue callando solo con la app a la vista: avisa la app.
const PUSH_ALWAYS = !/Chrome\/|Chromium\//.test((self.navigator && self.navigator.userAgent) || "");
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
    if (!PUSH_ALWAYS && cs.some(c => c.focused && c.visibilityState === "visible")) return; // si la app está a la vista, avisa la propia app
    return self.registration.showNotification(d.title || "Chat Retail MKT", { body: d.body || "", tag: d.tag || "rmh-chat", renotify: true, icon: "./icon-192.png", badge: "./icon-192.png", ...(d.vibrate ? { vibrate: d.vibrate, requireInteraction: true } : {}), data: { open: d.open || "", go: d.go || "" } });
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const open = (e.notification.data && e.notification.data.open) || "", go = (e.notification.data && e.notification.data.go) || "";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
    const c = cs[0];
    if (c){ c.postMessage(go ? { type: "openGo", go } : { type: "openChat", open }); return c.focus(); }
    if (go) return self.clients.openWindow("./?go=" + encodeURIComponent(go)); // un trabajo nuevo, una corrección o una publicación
    return self.clients.openWindow("./" + (open ? "?chat=" + encodeURIComponent(open) : "") + "#mensajes");
  }));
});
