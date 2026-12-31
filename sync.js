// Retail MKT Hub · conexión con Supabase: login real, guardado automático y sincronización en vivo.
// Se carga después del script principal de index.html y usa sus variables (PEOPLE, posts, jobs...).
//
// Cada colección se guarda como una fila de la tabla app_state:
//   s:<nombre>          compartida con todo el equipo
//   notes:<persona>     bloc de notas (solo lo ve su dueño)
//   prompts:<persona>   historial de prompts (solo lo ve su dueño)
//   comchk:<persona>    checks de las filas de Comercial (v304; solo los ve su dueño)
//   thread:<id>         conversación privada (solo la ven sus dos participantes)
//   chat:<grupo>        mensajes de un grupo del Chat (solo los ven sus integrantes, según s:CHAT_GROUPS)
// Encuestas y sugerencias (s:SURVEYS, s:SUGGESTIONS) solo las lee y guarda Admin total; los grupos los edita solo Admin total.
// Los cambios se detectan solos y se guardan a los segundos. Si dos personas cambian lo mismo a la vez,
// se combinan los cambios por elemento (id) en vez de pisarse.
const RMH = (() => {
  const cfg = window.RMH_CONFIG || {};
  const sb = window.supabase.createClient(cfg.url, cfg.key);
  const J = JSON.stringify;
  // Forma canónica (claves ordenadas): la base (jsonb) reordena las claves, así se compara el contenido real.
  const sortKeys = x => Array.isArray(x) ? x.map(sortKeys) : x && typeof x === "object" ? Object.keys(x).sort().reduce((o, k) => (o[k] = sortKeys(x[k]), o), {}) : x;
  const C = v => J(sortKeys(v));
  const enc = v => JSON.parse(J(v, (k, x) => x instanceof Set ? { __set:[...x] } : x));
  const dec = v => JSON.parse(J(v), (k, x) => x && typeof x === "object" && !Array.isArray(x) && Array.isArray(x.__set) && Object.keys(x).length === 1 ? new Set(x.__set) : x);
  const replaceArr = (arr, v) => { arr.length = 0; arr.push(...v); };
  const replaceObj = (obj, v) => { Object.keys(obj).forEach(k => delete obj[k]); Object.assign(obj, v); };
  // Preferencias de pantalla (van en localStorage) y contraseñas provisorias (nunca se guardan en la base).
  const LOCAL_ONLY = ["theme", "textSize", "motion", "tempPass"];

  const SHARED = {
    // v552 · Doble función: mientras alguien está «como» su segunda función, en la base queda siempre su función principal.
    PEOPLE:[() => PEOPLE.map(pp => { const c = { ...pp }; LOCAL_ONLY.forEach(k => delete c[k]);
      if (c.funcMain){ c.role = c.funcMain.role; if (c.funcMain.perfil) c.perfil = c.funcMain.perfil; else delete c.perfil; c.perms = c.funcMain.perms; c.brands = c.funcMain.brands ?? null; delete c.funcMain; }
      return c; }), v => {
      const keep = new Map(PEOPLE.map(pp => [pp.id, pp]));
      replaceArr(PEOPLE, v.map(pp => { const old = keep.get(pp.id); if (old) LOCAL_ONLY.forEach(k => { if (old[k] !== undefined) pp[k] = old[k]; }); return pp; }));
      PEOPLE.forEach(pp => { if (pp.perms instanceof Set) upgradePerms(pp); }); // secciones nuevas
      if (viewer){ const was = viewer; viewer = PEOPLE.find(pp => pp.id === viewer.id) || viewer; if (viewer !== was && was.funcMain && typeof funcInit === "function") funcInit(); } // v552: sigue en la función que eligió
      refreshPeople(); }],
    posts:[() => posts, v => { posts = v; }],
    jobs:[() => jobs, v => { jobs = v; }],
    jobCounter:[() => jobCounter, v => { jobCounter = v; }],
    NOTIFS:[() => NOTIFS, v => { NOTIFS = v; }],
    notifSeq:[() => notifSeq, v => { notifSeq = v; }],
    resetRequests:[() => resetRequests, v => { resetRequests = v; }],
    RECURRING:[() => RECURRING, v => { RECURRING = v; }],
    RECUR_DONE:[() => RECUR_DONE, v => { RECUR_DONE = v; }],
    RECUR_ST:[() => RECUR_ST, v => { RECUR_ST = v && typeof v === "object" && !Array.isArray(v) ? v : {}; }], // etapa de cada repetitivo por fecha
    SAT_OFF:[() => SAT_OFF, v => { SAT_OFF = v; }],
    SAT_TURN:[() => SAT_TURN, v => { SAT_TURN = v; }],
    PAUTA_LIMITS:[() => PAUTA_LIMITS, v => { PAUTA_LIMITS = v; }],
    PAUTA_PLAN:[() => PAUTA_PLAN, v => { PAUTA_PLAN = v; }],
    SUGGESTIONS:[() => SUGGESTIONS, v => { SUGGESTIONS = v; }],
    OBJECTIVES:[() => OBJECTIVES, v => { OBJECTIVES = v; }],
    MONTH_CAMPAIGNS:[() => MONTH_CAMPAIGNS, v => { MONTH_CAMPAIGNS = v; }],
    UPCOMING:[() => UPCOMING, v => { UPCOMING = v; }],
    SURVEYS:[() => SURVEYS, v => { SURVEYS = v; }],
    LINKS:[() => LINKS, v => { LINKS = v; }],
    AVISOS:[() => AVISOS, v => { AVISOS = v; }],
    CAMPAIGNS:[() => CAMPAIGNS, v => replaceArr(CAMPAIGNS, v)],
    META_ADS:[() => META_ADS, v => { META_ADS = v; }],
    META_FOLLOWERS:[() => META_FOLLOWERS, v => { META_FOLLOWERS = v || {}; }],
    META_DEMO:[() => META_DEMO, v => { META_DEMO = v || {}; }],
    META_POSTS:[() => META_POSTS, v => { META_POSTS = v || {}; }],
    META_STORIES:[() => META_STORIES, v => { META_STORIES = v && typeof v === "object" && !Array.isArray(v) ? v : {}; }], // v362: historias de Instagram (api/historias)
    STORY_SHARES:[() => STORY_SHARES, v => { STORY_SHARES = v && typeof v === "object" && !Array.isArray(v) ? v : {}; }], // v444: historias que volvimos a subir (las agrega la CM)
    STORY_IMGS:[() => STORY_IMGS, v => { STORY_IMGS = v && typeof v === "object" && !Array.isArray(v) ? v : {}; }], // v364: imágenes de las historias del top, en Drive
    META_CREATIVES:[() => META_CREATIVES, v => { META_CREATIVES = v || {}; }],
    META_INBOX:[() => META_INBOX, v => { META_INBOX = v || {}; }],
    META_DM:[() => META_DM, v => { META_DM = v || {}; }], // mensajes de Instagram en vivo (los escribe el webhook)
    META_IG_ACT:[() => META_IG_ACT, v => { META_IG_ACT = v && typeof v === "object" && !Array.isArray(v) ? v : {}; }], // comentarios y menciones de Instagram (webhook y /api/interacciones)
    META_DM_LOG:[() => META_DM_LOG, v => { META_DM_LOG = v || {}; }], // qué pasó con cada aviso de Meta (sin el texto)
    INBOX_DONE:[() => INBOX_DONE, v => { INBOX_DONE = v || {}; }],
    RECLAMOS:[() => RECLAMOS, v => { RECLAMOS = Array.isArray(v) ? v : []; }], // solo Admin total, Admin y CM
    META_REFS:[() => META_REFS, v => { META_REFS = v || {}; }],
    COMERCIAL:[() => COMERCIAL, v => { COMERCIAL = v || {}; }], // lo escribe el servidor (ofertas de Comercial)
    // v358: sin publicaciones de Canal de marcas que no tienen Canal de WhatsApp (Delimarket). Si alguna llega (cargada
    // desde una app sin actualizar), se descarta acá y, al guardar, se borra también de la base.
    CHANNEL_POSTS:[() => CHANNEL_POSTS, v => { CHANNEL_POSTS = Array.isArray(v) && typeof brandHasCanal === "function" ? v.filter(k => !k || typeof k !== "object" || brandHasCanal(k.brand)) : v; }],
    MAIN_PRIORITIES:[() => MAIN_PRIORITIES, v => { MAIN_PRIORITIES = v; }],
    CHAT_GROUPS:[() => CHAT_GROUPS, v => { CHAT_GROUPS = v; }],
    PRESENCE:[() => PRESENCE, v => { PRESENCE = v || {}; }],
    CHAT_MUTES:[() => CHAT_MUTES, v => { CHAT_MUTES = v || {}; }],
    CHAT_CLEARED:[() => CHAT_CLEARED, v => { CHAT_CLEARED = v || {}; }],
    STICKER_FAVS:[() => STICKER_FAVS, v => { STICKER_FAVS = v || {}; }],
    APP_FLAGS:[() => APP_FLAGS, v => { APP_FLAGS = v || {}; }],
    TEAM_IDEAS:[() => TEAM_IDEAS, v => { TEAM_IDEAS = Array.isArray(v) ? v : []; }],
    CM_LOAD:[() => CM_LOAD, v => { CM_LOAD = v && typeof v === "object" && !Array.isArray(v) ? v : { times:{}, vidLeft:{}, avail:{}, off:[], accounts:{} }; }], // carga de los CM: tiempos, horarios, ausencias y cuentas
    MSG_DUTY:[() => MSG_DUTY, v => { MSG_DUTY = v && typeof v === "object" && !Array.isArray(v) ? v : {}; }], // Mensajes: la atención de cada día por persona
    CM_REMINDERS:[() => CM_REMINDERS, v => { CM_REMINDERS = Array.isArray(v) ? v : CM_REM_DEF.map(r => ({ ...r, days:[...r.days] })); }], // recordatorios fijos del calendario de CM (v209)
    CM_ACTS:[() => CM_ACTS, v => { CM_ACTS = Array.isArray(v) ? v : []; }], // actividades de CM (encuestas, fotos, DL, regalos, sorteos, vales) (v220)
    PLAN_TXT:[() => PLAN_TXT, v => { PLAN_TXT = Array.isArray(v) ? v : []; }], // Plan de posteo: calendario de texto del mes (v249)
    INFLUENCERS:[() => INFLUENCERS, v => { INFLUENCERS = Array.isArray(v) ? v : []; }], // cumpleaños de influencers de las marcas (solo Admin total y CM)
    // v428 · Influencers (CM): la lista con lo que sube cada uno por mes, lo marcado y verificado, y lo que trae Instagram (solo lectura)
    INFLU_PLAN:[() => INFLU_PLAN, v => { INFLU_PLAN = Array.isArray(v) ? v : JSON.parse(JSON.stringify(IFL_DEF)); }],
    INFLU_MARKS:[() => INFLU_MARKS, v => { INFLU_MARKS = Array.isArray(v) ? v : []; }],
    META_INFLU:[() => META_INFLU, v => { META_INFLU = v && typeof v === "object" && !Array.isArray(v) ? v : {}; }],
    ESCRACHES:[() => ESCRACHES, v => { ESCRACHES = Array.isArray(v) ? v : []; }], // Búsqueda de Escraches: los cargados y las marcas (solo Admin total, Admin y CM)
    PEDIDOS_COM:[() => PEDIDOS_COM, v => { PEDIDOS_COM = Array.isArray(v) ? v : []; }],
    ADM_JOBS:[() => ADM_JOBS, v => { ADM_JOBS = Array.isArray(v) ? v : []; }], // v401: Tablero de trabajos de Administración de Marketing (solo Admin total, Admin y Administración; también en la base)
    ADM_EVENTS:[() => ADM_EVENTS, v => { ADM_EVENTS = Array.isArray(v) ? v : []; }], // v401: Eventos de Administración (lo mismo)
    ADM_PROV:[() => ADM_PROV, v => { ADM_PROV = Array.isArray(v) ? v : []; }], // v472: Proveedores de Administración de Marketing (lo mismo: solo Admin total, Admin y Administración)
    ADM_PROV_PRE:[() => ADM_PROV_PRE, v => { ADM_PROV_PRE = v && typeof v === "object" && !Array.isArray(v) ? v : {}; }], // v474: los precios de los proveedores (asientos de SAP con monto): solo Marlene, Admin y Admin total
    ADM_LOC:[() => ADM_LOC, v => { ADM_LOC = v && typeof v === "object" && !Array.isArray(v) ? v : {}; }], // v477: lo que se completa de cada local (ciudad, encargado, teléfono…): solo Admin total, Admin y Administración
    ADM_MEDIOS:[() => ADM_MEDIOS, v => { ADM_MEDIOS = Array.isArray(v) ? v : []; }], // v486: Publicidad en medios (TV, radio, prensa, vía pública, influencers): como todo lo del área
    ADM_SPOTS:[() => ADM_SPOTS, v => { ADM_SPOTS = Array.isArray(v) ? v : []; }], // v523: Spots y pantallas (lo que sale ahora en TV, en las pantallas de los locales y en la vía pública): lo lee todo el equipo; v524: también lo guarda (el contenido), las fechas y dónde sale los cargan Admin total, Admin y Administración
    ADM_MED_PRE:[() => ADM_MED_PRE, v => { ADM_MED_PRE = v && typeof v === "object" && !Array.isArray(v) ? v : {}; }], // v486: el costo de cada aviso: solo Marlene, Admin y Admin total
    ADM_FACT:[() => ADM_FACT, v => { ADM_FACT = Array.isArray(v) ? v : []; }], // v460: Facturas del mes de Administración de Marketing (lo mismo: solo Admin total, Admin y Administración)
    BANCO_DATOS:[() => BANCO_DATOS, v => { BANCO_DATOS = v && typeof v === "object" && !Array.isArray(v) ? v : {}; }], // v511: Banco de Imágenes: nombre, marca, medida y observaciones de cada foto (por código); lo ve y lo carga todo el equipo
    BANCO_DRIVE:[() => BANCO_DRIVE, v => { BANCO_DRIVE = v && typeof v === "object" && Array.isArray(v.folders) && Array.isArray(v.files) ? v : null; }], // v511: las carpetas y fotos que leyó el servidor en Drive (solo lectura)
    BANCO_FOTOS:[() => BANCO_FOTOS, v => { BANCO_FOTOS = Array.isArray(v) ? v : []; }], // v511: fotos de productos subidas que quedaron en la app hasta pasarlas a Drive
    BANCO_CONEX:[() => BANCO_CONEX, v => { BANCO_CONEX = v && typeof v === "object" && !Array.isArray(v) ? v : {}; }], // v519: fotos del Banco conectadas a mano con un producto de Comercial (código → foto), desde «Falta foto»; lo carga el equipo que edita el Banco
    ADM_FOTOS:[() => ADM_FOTOS, v => { ADM_FOTOS = Array.isArray(v) ? v : []; }], // v405: Fotos en los locales (lo mismo) // v242: pedidos de activaciones de Comercial (los compradores)
    CAMP_FOLDERS:[() => CAMP_FOLDERS, v => { CAMP_FOLDERS = Array.isArray(v) ? v : CF_DEF.map(c => ({ ...c, brands:[...c.brands] })); }], // v344: campañas (carpetas de la Planificación)
    APP_VIDEO:[() => APP_VIDEO, v => { APP_VIDEO = v && typeof v === "object" && !Array.isArray(v) ? v : {}; }], // v374: el video de la app (v394: lo ve todo el equipo; lo cambia Admin total)
    DRAFTS:[() => DRAFTS, v => { DRAFTS = v && typeof v === "object" && !Array.isArray(v) ? v : {}; window.draftsSynced?.(); }], // v369: borradores de pedidos (solo Admin total)
    AGENTS:[() => AGENTS, v => { AGENTS = v && typeof v === "object" && !Array.isArray(v) ? v : {}; }], // v326: entrenamiento y skills de los agentes (Oficina de Agentes)
    AGENT_CHAT:[() => AGENT_CHAT, v => { AGENT_CHAT = Array.isArray(v) ? v : []; }], // v326: las charlas con los agentes
    PROMPT_LOG:[() => PROMPT_LOG, v => { PROMPT_LOG = Array.isArray(v) ? v : []; }], // v334: los prompts de imágenes que se generan (sin nombres; SantIAgo)
    COPY_LOG:[() => COPY_LOG, v => { COPY_LOG = Array.isArray(v) ? v : []; }], // v334: los copys del Generador de copy (sin nombres; ClaudIA)
    CRONOGRAMA:[() => CRONOGRAMA, v => { CRONOGRAMA = v && typeof v === "object" && !Array.isArray(v) ? v : {}; }], // v326: Cronograma de Acciones (lo cambia Admin total)
    PUB_VENTA:[() => PUB_VENTA, v => { PUB_VENTA = v && typeof v === "object" && !Array.isArray(v) ? v : {}; }], // v516: Publicado y alcance, códigos confirmados
    VENTAS_PROD:[() => VENTAS_PROD, v => { VENTAS_PROD = v && typeof v === "object" && !Array.isArray(v) ? v : {}; }], // v516: ventas por día y producto
    VENTAS_DIA:[() => VENTAS_DIA, v => { VENTAS_DIA = v && typeof v === "object" && !Array.isArray(v) ? v : {}; }], // v520: ventas por marca, tienda y canal (reportes PDF)
    RESUMEN_EJEC:[() => RESUMEN_EJEC, v => { RESUMEN_EJEC = v && typeof v === "object" && !Array.isArray(v) ? v : {}; }], // v400: notas del Resumen ejecutivo (reunión con el CEO; Admin total y Admin)
    TV_SCREENS:[() => TV_SCREENS, v => { TV_SCREENS = v && typeof v === "object" && !Array.isArray(v) ? v : {}; }], // v266: qué muestra cada televisor (TV 1 a TV 4); lo cambia Admin total
    // v375 · Panel de Seguimiento: quién lo ve (lo cambia Admin total) y el panel (solo esas personas y Admin total; también en la base).
    // Si a esta persona le dan el acceso, se trae el panel enseguida; si se lo sacan, se borra la copia de este dispositivo.
    SEG_ACCESS:[() => SEG_ACCESS, v => { const was = segIn(); SEG_ACCESS = Array.isArray(v) ? v.filter(x => typeof x === "string") : [...SEG_ACCESS_DEF]; const now = segIn();
      if (now && !was) setTimeout(() => catchUp(), 300);
      if (was && !now){ SEGUIMIENTO = undefined; base.delete("s:SEGUIMIENTO"); } }],
    SEGUIMIENTO:[() => SEGUIMIENTO, v => { SEGUIMIENTO = v && typeof v === "object" && !Array.isArray(v) ? v : undefined; }], // sin datos de la base: undefined (no se crea solo)
  };
  // Claves que solo existen para Admin total (la base no se las deja leer ni guardar al resto).
  const ADMIN_ONLY = new Set(["s:SUGGESTIONS", "s:SURVEYS", "s:DRAFTS"]); // v369: los borradores de pedidos
  // Claves que solo existen para Admin total, Admin y CM (reclamos de clientes: tienen nombres y datos personales).
  const CM_ONLY = new Set(["s:RECLAMOS", "s:ESCRACHES", "s:META_DM", "s:META_DM_LOG", "s:META_IG_ACT", "s:INFLU_PLAN", "s:INFLU_MARKS", "s:META_INFLU"]); // v428: Influencers (en la base los lee el equipo; acá solo los bajan quienes ven la sección)
  const isCMish = () => ["Admin total", "Admin", "CM"].includes(member?.role);
  // v486: Administración de Marketing ve Influencers (desde v460 tenía la sección pero no bajaba los datos): solo los baja para ver, nunca los guarda.
  const IFL_KEYS = new Set(["s:INFLU_PLAN", "s:INFLU_MARKS", "s:META_INFLU"]), isAdmRole = () => member?.role === "Administración";
  // Claves que solo leen y guardan Admin total y CM (Admin, no): los cumpleaños de influencers.
  const ATCM_ONLY = new Set(["s:INFLUENCERS", "s:PLAN_TXT"]);
  const isATCM = () => ["Admin total", "CM"].includes(member?.role);
  // Claves que solo usan Admin total y Admin (v326: la Oficina de Agentes): las demás personas no las bajan.
  const ADM_ONLY = new Set(["s:AGENTS", "s:AGENT_CHAT", "s:CRONOGRAMA", "s:RESUMEN_EJEC"]); // v400: + el Resumen ejecutivo // solo Admin total y Admin (también en la base) · v394: s:APP_VIDEO lo lee todo el equipo
  const isAdm = () => ["Admin total", "Admin"].includes(member?.role);
  // v401: Administración de Marketing: solo la bajan y la guardan Admin total, Admin y el rol Administración (también en la base).
  const ADMMKT_ONLY = new Set(["s:ADM_JOBS", "s:ADM_EVENTS", "s:ADM_FOTOS", "s:ADM_FACT", "s:ADM_PROV", "s:ADM_LOC", "s:ADM_MEDIOS", "s:ADM_SPOTS"]); // v523: + Spots y pantallas · v486: + la publicidad en medios · v477: + los locales // v472: + los proveedores // v460: + las facturas // v405: + las fotos de los locales
  // v490: los Locales los baja todo el equipo (solo para leer; los guardan solo Admin total, Admin y Administración, también en la base).
  const TEAM_READ = new Set(["s:ADM_LOC", "s:ADM_SPOTS"]); // v523: + Spots y pantallas (lo mismo: lo ve todo el equipo)
  // v524: Spots y pantallas también lo guarda el equipo (Diseño, CM… suben el video o la imagen; las fechas y dónde sale los cargan los de medios).
  const TEAM_WRITE = new Set(["s:ADM_SPOTS"]), teamOk = () => !!member && !["Revisor", "Comercial", "TV", "Pasantía"].includes(member.role);
  // v475: Alyssa es «Admin digital»: Admin total en todo lo demás, pero no baja ni guarda nada de Administración de Marketing.
  // v531: es un perfil de la cuenta (members.perfil), no una persona fija: se elige en Usuarios y permisos.
  const isDigital = () => member?.role === "Admin total" && member?.perfil === "Admin digital";
  const isAdmMkt = () => ["Admin total", "Admin", "Administración"].includes(member?.role) && !isDigital();
  // v474: los precios de los proveedores los bajan y los guardan solo Admin total, Admin y Marlene (también en la base).
  const PRICE_ONLY = new Set(["s:ADM_PROV_PRE", "s:ADM_MED_PRE"]), // v486: + el costo de los avisos en medios
    // v504: entre los Admin, solo Patricia y Emanuel (Enrique Ortiz es Admin para hacer pedidos, pero el dinero no lo ve).
    isPrice = () => (member?.role === "Admin total" && !isDigital()) || (member?.role === "Admin" && ["patricia", "emanuel"].includes(me)) || (member?.role === "Administración" && member?.perfil === "Admin administración"); // v531: la jefa del área (perfil Admin administración; hoy Marlene)
  // v476: la pauta de Meta Ads (campañas, anuncios, las pautas del mes, el plan y el presupuesto) la bajan y la guardan solo
  // Admin total (Fede y Alyssa, Admin digital) y Admin (también en la base).
  const PAUTA_ONLY = new Set(["s:CAMPAIGNS", "s:META_ADS", "s:META_CREATIVES", "s:PAUTA_PLAN", "s:PAUTA_LIMITS"]);
  // Claves que todos leen pero solo Admin total guarda. (Los grupos de chat los crea cualquiera: la base controla
  // que cada uno cambie solo los suyos.)
  const ADMIN_WRITE = new Set(["s:TV_SCREENS", "s:CRONOGRAMA", "s:APP_VIDEO", "s:SEG_ACCESS"]); // v326: el Cronograma de Acciones lo mira Admin y lo cambia Admin total · v374: el video de la app · v375: quién ve el Panel de Seguimiento
  const isAT = () => member?.role === "Admin total";
  // v454 · Encuestas y Sugerencias (y v517, Publicado y alcance con sus ventas): solo Fede (ni los otros Admin total las bajan ni las guardan; también en la base).
  const FEDE_ONLY = new Set(["s:SUGGESTIONS", "s:SURVEYS", "s:PUB_VENTA", "s:VENTAS_PROD", "s:VENTAS_DIA"]), isFede = () => isAT() && me === "fede";
  // v375: el Panel de Seguimiento (s:SEGUIMIENTO) lo bajan y lo guardan solo las personas de s:SEG_ACCESS y Admin total.
  const segIn = () => !!member && !["Revisor", "Comercial", "TV", "Pasantía"].includes(member.role) && (isAT() || (Array.isArray(SEG_ACCESS) ? SEG_ACCESS : []).includes(me));

  let me = null, member = null, previewing = false, ready = false;
  const base = new Map(); // clave → { v: versión en el servidor, json: lo último que coincidió con el servidor }

  function localKeys(){
    return [...Object.keys(SHARED).map(k => "s:" + k).filter(k => (isAT() || !ADMIN_ONLY.has(k)) && (isFede() || !FEDE_ONLY.has(k)) && (isCMish() || !CM_ONLY.has(k) || (IFL_KEYS.has(k) && isAdmRole())) && (isATCM() || !ATCM_ONLY.has(k)) && (isAdm() || !ADM_ONLY.has(k)) && (isAdmMkt() || !ADMMKT_ONLY.has(k) || (TEAM_READ.has(k) && !["Revisor", "Comercial", "TV", "Pasantía"].includes(member?.role))) && (isPrice() || !PRICE_ONLY.has(k)) && (isAdm() || !PAUTA_ONLY.has(k)) && (k !== "s:SEGUIMIENTO" || segIn())), "notes:" + me, "prompts:" + me, "comchk:" + me,
      ...THREADS.filter(t => t.a === me || t.b === me).map(t => "thread:" + t.id),
      ...CHAT_GROUPS.filter(g => chatMember(g, { id:me, role:member?.role })).map(g => "chat:" + g.id)]; // siempre con quien inició sesión
  }
  // Las filas que esta persona usa: sus colecciones, sus charlas y sus grupos de chat. Las demás (claves viejas que el
  // código ya no conoce, como s:OBJ_PROPOSALS, o que puede leer pero no usa, como s:PLAN_TXT para Diseño) no se bajan.
  // Antes se intentaban aplicar en cada revisión, fallaban (o no quedaban anotadas) y se volvían a bajar cada 10 s.
  function wantedFn(){ const keys = new Set(localKeys()); return k => k.startsWith("thread:") || k.startsWith("chat:") || keys.has(k); }
  function getLocal(key){
    if (key.startsWith("s:")){ const h = SHARED[key.slice(2)]; return h ? h[0]() : undefined; }
    if (key.startsWith("notes:")) return NOTES[me] || [];
    if (key.startsWith("prompts:")) return PROMPT_HISTORY[me] || [];
    if (key.startsWith("comchk:")) return COM_CHECKS[me] || {};
    if (key.startsWith("chat:")){ const id = key.slice(5); return CHATS[id] || (CHATS[id] = { id, msgs:[], seen:{} }); }
    return THREADS.find(t => "thread:" + t.id === key);
  }
  function setLocal(key, v){
    if (key.startsWith("s:")){ const h = SHARED[key.slice(2)]; if (h) h[1](v); }
    else if (key.startsWith("notes:")){ if (key === "notes:" + me) NOTES[me] = v; }
    else if (key.startsWith("prompts:")){ if (key === "prompts:" + me) PROMPT_HISTORY[me] = v; }
    else if (key.startsWith("comchk:")){ if (key === "comchk:" + me) COM_CHECKS[me] = v || {}; }
    else if (key.startsWith("chat:")) CHATS[key.slice(5)] = v;
    else if (key.startsWith("thread:")){ const i = THREADS.findIndex(t => "thread:" + t.id === key); if (i >= 0) THREADS[i] = v; else THREADS.push(v); }
  }

  // Combina dos versiones (ya codificadas) que partieron de la misma base: gana lo que cambió cada lado; en listas, por id.
  const isObj = x => x && typeof x === "object" && !Array.isArray(x);
  const hasIds = a => Array.isArray(a) && a.every(x => isObj(x) && "id" in x);
  // union (solo en las charlas): si los dos lados crearon lo mismo a la vez —por ejemplo, la misma conversación
  // nueva desde dos dispositivos— se juntan los dos como si hubieran partido de algo vacío (antes ganaba lo de este
  // lado y se perdían los mensajes del otro).
  const CONVO = k => /^(thread|chat):/.test(k);
  // v551 · Los avisos (s:NOTIFS) de antes pueden tener el mismo número siendo avisos distintos: se reconocen por número,
  // destinatario, tipo y trabajo. Antes, por el número solo, uno pisaba al otro y el aviso a Admin total desaparecía.
  const ident = x => typeof x.to === "string" && typeof x.type === "string" ? [x.id, x.to, x.type, x.job || "", x.post || ""].join("|") : x.id;
  function merge(b, l, r, union){
    if (C(l) === C(r)) return l;
    if (b === undefined){
      if (l === undefined) return r;
      if (r === undefined || !union) return l;
      if (Array.isArray(l) && Array.isArray(r)) b = [];
      else if (isObj(l) && isObj(r)) b = {};
      else return l;
    }
    if (C(l) === C(b)) return r;
    if (C(r) === C(b)) return l;
    if (typeof l === "number" && typeof r === "number") return Math.max(l, r);
    if (hasIds(b) && hasIds(l) && hasIds(r)){
      const bm = new Map(b.map(x => [ident(x), x])), lm = new Map(l.map(x => [ident(x), x])), rm = new Map(r.map(x => [ident(x), x])), out = [];
      r.forEach(x => {
        const bx = bm.get(ident(x)), lx = lm.get(ident(x));
        if (!bx || !lx){ if (bx && C(x) === C(bx)) return; out.push(x); return; } // nuevo en el servidor, o borrado acá pero cambiado allá
        out.push(merge(bx, lx, x, union));
      });
      const ids = new Set(out.map(x => x.id));
      l.forEach(x => {
        const k = ident(x);
        if (rm.has(k) && bm.has(k)) return;
        if (bm.has(k)){ if (C(x) !== C(bm.get(k))) out.push(x); return; } // borrado allá pero cambiado acá
        if (!ids.has(x.id)){ out.push(x); ids.add(x.id); return; } // nuevo acá
        if (rm.has(k) && C(x) === C(rm.get(k))) return;
        if (union){ const i = out.findIndex(y => y.id === x.id); if (i >= 0){ out[i] = merge(undefined, x, out[i], true); return; } } // el mismo mensaje en los dos lados
        // Las dos personas crearon algo con el mismo número: el de acá recibe otro.
        const nums = [...ids, ...l.map(y => y.id)].filter(i => typeof i === "number"); // también los de acá, para no repetir el del que sigue
        const id = typeof x.id === "number" ? Math.max(0, ...nums) + 1 : x.id + "-" + Math.random().toString(36).slice(2, 5);
        ids.add(id); out.push({ ...x, id });
      });
      return out;
    }
    if (Array.isArray(b) && Array.isArray(l) && Array.isArray(r) && [...b, ...l, ...r].every(x => !x || typeof x !== "object")){
      const bs = new Set(b.map(J)), ls = new Set(l.map(J)), rs = new Set(r.map(J));
      return [...r.filter(x => !(bs.has(C(x)) && !ls.has(C(x)))), ...l.filter(x => !bs.has(C(x)) && !rs.has(C(x)))];
    }
    if (isObj(b) && isObj(l) && isObj(r)){
      const out = {};
      new Set([...Object.keys(l), ...Object.keys(r)]).forEach(k => { const v = merge(b[k], l[k], r[k], union); if (v !== undefined) out[k] = v; });
      return out;
    }
    return l;
  }

  // ---------- guardado ----------
  let flushing = null, lastSeen = "", changedAt = 0, dirtySince = 0, rerenderPending = false, saveErrShown = false, retryAt = 0;
  // Pendiente de guardar: cambió desde lo último del servidor, o todavía no existe en la base (v 0: se crea).
  // De solo lectura: las escriben las funciones de Meta; la app las lee pero nunca las guarda.
  const READONLY = new Set(["s:META_FOLLOWERS", "s:META_DEMO", "s:META_POSTS", "s:META_CREATIVES", "s:META_INBOX", "s:META_REFS", "s:COMERCIAL", "s:META_DM", "s:META_DM_LOG", "s:META_IG_ACT", "s:META_STORIES", "s:META_INFLU", "s:BANCO_DRIVE"]); // v511: s:BANCO_DRIVE la escribe el servidor (lista de Drive del Banco de Imágenes)
  // El Revisor (usuario de la revisión de Meta) solo guarda “contestado” y su presencia: la base tampoco le deja otra cosa.
  const REVISOR_SAVE = new Set(["s:INBOX_DONE", "s:PRESENCE"]);
  // Comercial (los compradores) solo guarda sus pedidos, su presencia y su perfil: la base tampoco le deja otra cosa.
  const COMERCIAL_SAVE = new Set(["s:PEDIDOS_COM", "s:PRESENCE", "s:PEOPLE"]);
  // TV (v266, los televisores de la oficina) solo guarda su presencia y su perfil: la base tampoco le deja otra cosa.
  const TV_SAVE = new Set(["s:PRESENCE", "s:PEOPLE"]);
  // Pasantía (v521, usuario compartido para cargar las fotos que faltan) solo guarda lo del Banco de Imágenes (datos de cada foto,
  // fotos guardadas en la app y fotos conectadas a un producto de Comercial) y su presencia: la base tampoco le deja otra cosa.
  const PASANTIA_SAVE = new Set(["s:BANCO_DATOS", "s:BANCO_FOTOS", "s:BANCO_CONEX", "s:PRESENCE"]);
  const noSave = k => READONLY.has(k) || (IFL_KEYS.has(k) && isAdmRole()) || (ADMIN_WRITE.has(k) && !isAT()) || (FEDE_ONLY.has(k) && !isFede()) || (PRICE_ONLY.has(k) && !isPrice()) || (ADMMKT_ONLY.has(k) && !isAdmMkt() && !(TEAM_WRITE.has(k) && teamOk())) || (PAUTA_ONLY.has(k) && !isAdm()) || (member?.role === "Revisor" && !REVISOR_SAVE.has(k)) || (member?.role === "Comercial" && !COMERCIAL_SAVE.has(k)) || (member?.role === "TV" && !TV_SAVE.has(k)) || (member?.role === "Pasantía" && !PASANTIA_SAVE.has(k));
  function dirtyKeys(){ return localKeys().filter(k => { if (noSave(k) || getLocal(k) === undefined) return false; const b = base.get(k); return !b || b.v === 0 || C(enc(getLocal(k))) !== b.json; }); }
  async function saveKey(key){
    if (noSave(key)) return;
    for (let attempt = 0; attempt < 4; attempt++){
      const data = enc(getLocal(key)), json = C(data), b = base.get(key);
      if (b && b.v > 0 && b.json === json) return;
      const { data: v, error } = await sb.rpc("save_state", { p_key:key, p_data:data, p_base:b?.v || 0 });
      if (error) throw error;
      if (v !== null && v !== undefined){ base.set(key, { v, json }); return; }
      // Conflicto: alguien lo cambió antes. Se trae lo último y se combinan los cambios.
      const { data: row, error: e2 } = await sb.from("app_state").select("key, data, version").eq("key", key).maybeSingle();
      if (e2) throw e2;
      if (!row){ base.delete(key); continue; }
      const merged = merge(b?.json ? JSON.parse(b.json) : undefined, enc(getLocal(key)), row.data, CONVO(key));
      base.set(key, { v:row.version, json:C(row.data) });
      setLocal(key, dec(merged)); scheduleRender([key]);
    }
  }
  // Una conexión colgada no puede trabar el guardado: a los 20 s se corta y se reintenta.
  const withTimeout = p => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("tiempo de espera agotado")), 20000))]);
  // ---------- respaldo en el dispositivo ----------
  // Lo que todavía no llegó a la base se copia en este dispositivo (por persona). Si la sesión se corta o la página se
  // recarga antes de guardar, al volver a entrar se recupera y se combina con lo último de la base (no se pierde).
  const PEND = () => "rmh-pend-" + me;
  function stashPending(){
    try {
      if (!me || previewing || !ready) return;
      const keys = dirtyKeys();
      if (!keys.length){ localStorage.removeItem(PEND()); return; }
      localStorage.setItem(PEND(), J({ at:Date.now(), items:keys.map(k => [k, base.get(k)?.json || null, enc(getLocal(k))]) }));
    } catch (e) {}
  }
  function restorePending(){
    try {
      const raw = localStorage.getItem(PEND()); if (!raw) return 0;
      const p = JSON.parse(raw); localStorage.removeItem(PEND());
      if (!p || Date.now() - (p.at || 0) > 7 * 864e5) return 0;
      let n = 0;
      (p.items || []).forEach(([k, b, local]) => {
        if (noSave(k) || !(localKeys().includes(k) || k.startsWith("thread:"))) return;
        const cur = getLocal(k) === undefined ? undefined : enc(getLocal(k)), merged = merge(b ? JSON.parse(b) : undefined, local, cur, CONVO(k));
        if (C(merged) !== C(cur)){ setLocal(k, dec(merged)); n++; }
      });
      return n;
    } catch (e){ console.warn("restorePending", e); return 0; }
  }
  // ---------- sesión cortada ----------
  // Si la sesión se corta (por ejemplo, la hora de la compu está mal y no se puede renovar), la app no lo puede guardar:
  // se avisa bien visible, lo cargado queda en el dispositivo y se vuelve a entrar sin recargar la página.
  let authLost = false, loggingOut = false;
  const isAuthErr = e => !!e && (e.status === 401 || e.code === "PGRST301" || e.code === "PGRST303" || /jwt|not authenticated|invalid refresh token|refresh token not found|session/i.test(e.message || ""));
  function lostSession(){
    if (authLost || !ready || previewing || loggingOut) return;
    authLost = true; stashPending(); setStatus("sin guardar");
    let b = $id("lostBar");
    if (!b){ b = document.createElement("div"); b.id = "lostBar"; b.className = "lostbar"; b.setAttribute("role", "alert"); document.body.appendChild(b); }
    b.innerHTML = `<div><b>Se cortó tu sesión: lo que cargues ahora no se guarda en la base.</b><span>No cierres ni recargues la página. Volvé a entrar y se guarda solo lo que cargaste.</span></div><button type="button" class="btn sm primary" id="lostRe">Volver a entrar</button>`;
    b.hidden = false; $id("lostRe").onclick = () => showLogin();
    try { toast("Se cortó tu sesión. Volvé a entrar para guardar lo que cargaste."); } catch (e) {}
  }
  // La hora de la computadora desfasada hace que la sesión se renueve sin parar y termine cortándose.
  // Se compara con la hora del servidor de la app (encabezado Date de una respuesta de este mismo sitio).
  // Diferencia entre la hora de esta compu y la del servidor (ms). El chat la usa para que la hora de cada mensaje
  // sea la real aunque la compu esté adelantada o atrasada (si no, sus mensajes quedaban fuera de orden).
  // Se mide al abrir la app (antes de entrar), cada 30 min y cada vez que se vuelve a la app (el celular pudo
  // cambiar la hora mientras estaba bloqueado).
  let clockOffset = 0, clockTimer = 0, clockAt = 0;
  async function checkClock(){
    clockAt = Date.now();
    try {
      // La hora de la compu: Date.now() (la del sistema). No performance.timeOrigin + now(): ese reloj se frena
      // mientras la compu está suspendida (Mac con la tapa cerrada) y daba "atrasada" con la hora bien.
      const clock = () => Date.now();
      const t0 = clock(), r = await fetch("sw.js?t=" + Math.round(t0), { method:"HEAD", cache:"no-store" }), d = Date.parse(r.headers.get("date") || "");
      if (isNaN(d)) return;
      const off = d + 500 - (t0 + clock()) / 2; clockOffset = Math.abs(off) > 2000 ? Math.round(off) : 0; // la hora del servidor viene en segundos enteros
      const skew = Math.round(((t0 + clock()) / 2 - d) / 60000), old = $id("clockBar");
      if (Math.abs(skew) < 3){ old?.remove(); return; }
      const b = old || Object.assign(document.createElement("div"), { id:"clockBar", className:"lostbar warn" }); b.setAttribute("role", "alert");
      b.innerHTML = `<div><b>La hora de esta computadora está ${skew > 0 ? "adelantada" : "atrasada"} ${Math.abs(skew) >= 90 ? Math.round(Math.abs(skew) / 60) + " h" : Math.abs(skew) + " min"}.</b><span>Corregila (Windows: Configuración → Hora e idioma → “Establecer la hora automáticamente”; Mac: Configuración del Sistema → General → Fecha y hora → “Ajustar automáticamente”). Con la hora mal, la sesión se corta y no se guarda lo que cargás.</span></div><button type="button" class="btn sm" data-clockok>Entendido</button>`;
      if (!old) document.body.appendChild(b);
      b.querySelector("[data-clockok]").onclick = () => b.remove();
    } catch (e) {}
  }
  function flush(){
    if (!ready || previewing || authLost) return Promise.resolve();
    if (flushing) return flushing;
    // Sin nada propio para guardar (por ejemplo, solo llegó un cambio de otra persona) no se arranca un guardado.
    // Antes, ese guardado vacío terminaba al instante y quedaba marcado como “en curso” para siempre,
    // y lo que la persona cargaba después no se guardaba hasta recargar la página.
    const keys = dirtyKeys();
    if (!keys.length){ setStatus(""); return Promise.resolve(); }
    const run = (async () => {
      // v551: si una colección falla (por ejemplo, la base tardó de más), se guardan igual las otras: antes se cortaba ahí y los
      // avisos, que van después de los pedidos, no salían hasta el próximo intento (o nunca, si se cerraba la app).
      let bad = null;
      try { for (const k of keys) try { await withTimeout(saveKey(k)); } catch (e){ bad = bad || e; if (isAuthErr(e)) break; } if (bad) throw bad; setStatus(""); saveErrShown = false; stashPending(); }
      catch (err){ console.error(err); stashPending(); setStatus("sin guardar"); retryAt = Date.now() + 5000;
        if (isAuthErr(err)) lostSession(); else if (!saveErrShown){ saveErrShown = true; toast("No se pudo guardar: revisá la conexión. Se vuelve a intentar solo."); } }
      finally { if (flushing === run) flushing = null; }
    })();
    flushing = run;
    return run;
  }
  // Revisa cambios cada segundo y guarda cuando se dejó de tocar (o cada 4 s si se sigue escribiendo).
  // v550: solo lo que esta persona puede guardar (noSave fuera). Antes se pasaba a texto TODO cada segundo (~10 MB, con los datos
  // de Meta, que nadie guarda desde la app): en un televisor de 1 GB (el LG de la oficina, que guarda solo su presencia y su perfil)
  // eso llenaba la memoria de basura y el navegador se cerraba. Lo que no se puede guardar no se guardaba igual (dirtyKeys).
  setInterval(() => {
    if (!ready || previewing) return;
    const snap = J(localKeys().filter(k => !noSave(k)).map(k => [k, enc(getLocal(k))]));
    const now = Date.now();
    if (snap !== lastSeen){ lastSeen = snap; changedAt = now; if (!dirtySince) dirtySince = now; setStatus(authLost ? "sin guardar" : "guardando…"); stashPending(); }
    if (dirtySince && (now - changedAt > 800 || now - dirtySince > 4000)){ dirtySince = 0; flush(); }
    else if (retryAt && now >= retryAt){ retryAt = 0; flush(); } // reintento después de un error de conexión
  }, 1000);
  addEventListener("pagehide", () => flush());
  // Si se cierra la app con algo sin guardar (por ejemplo, un pedido recién creado), el navegador pregunta antes de cerrar.
  addEventListener("beforeunload", e => {
    if (!ready || previewing) return;
    let pending = !!flushing; try { pending = pending || dirtyKeys().length > 0; } catch (err) {}
    if (pending){ stashPending(); flush(); e.preventDefault(); e.returnValue = ""; }
  });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });

  // ---------- carga y tiempo real ----------
  function applyRow(row){
    const key = row.key, b = base.get(key);
    if (b && b.v >= row.version) return false;
    const local = getLocal(key) === undefined ? undefined : enc(getLocal(key));
    // Una charla nueva que acá todavía no se guardó (sin base) también se combina: no se pierde lo que se escribió.
    const dirty = local !== undefined && (b ? C(local) !== b.json : CONVO(key));
    setLocal(key, dec(dirty ? merge(b ? JSON.parse(b.json) : undefined, local, row.data, CONVO(key)) : row.data));
    base.set(key, { v:row.version, json:C(row.data) });
    return true;
  }
  // ---------- solo lo que cambió (v320) ----------
  // Cuando cambia una colección grande, la base anota solo lo que cambió respecto de la versión anterior
  // (public.app_state_delta, migración 20261102120000_solo_los_cambios.sql). Si este dispositivo tiene la versión
  // anterior, pide esos pasos (unos KB) y los aplica, en vez de bajar la fila entera (s:posts, 214 KB, se bajaba ~580
  // veces por día). Si falta algún paso, si algo no coincide (largo, ids) o si falla, baja la fila entera como antes.
  const DELTA_MIN = 8000, DELTA_MAX = 40;
  let deltaOff = false; // la base todavía no tiene la tabla (o no la deja leer): no se vuelve a intentar en esta sesión
  /*DELTA*/function applyDelta(cur, d){
    const isO = x => !!x && typeof x === "object" && !Array.isArray(x), K = x => JSON.stringify(x);
    if (!isO(d)) return null;
    if (d.t === "o"){ // objeto: claves nuevas o cambiadas, y claves borradas
      if (!isO(cur) || !isO(d.ch) || !Array.isArray(d.rm)) return null;
      const out = { ...cur }; d.rm.forEach(k => { delete out[k]; }); Object.assign(out, d.ch);
      return Object.keys(out).length === d.n ? out : null;
    }
    if (d.t !== "a" || !Array.isArray(cur) || !Array.isArray(d.ch) || !Array.isArray(d.rm)) return null;
    // Cada elemento por su id; si el id se repite, la segunda vez es [id, 1], la tercera [id, 2]… (igual que la base).
    const okId = x => isO(x) && (typeof x.id === "string" || typeof x.id === "number"), seen = new Map(), m = new Map(), ci = [];
    for (const x of cur){ if (!okId(x)) return null; const n = seen.get(K(x.id)) || 0; seen.set(K(x.id), n + 1); const k = K(n ? [x.id, n] : x.id); ci.push(k); m.set(k, x); }
    const rm = new Set(d.rm.map(K)); rm.forEach(k => m.delete(k));
    for (let j = 0; j < d.ch.length; j++){ const x = d.ch[j], n = Array.isArray(d.co) ? d.co[j] || 0 : 0; if (!okId(x)) return null; m.set(K(n ? [x.id, n] : x.id), x); }
    let ids = null;
    if (Array.isArray(d.ord)) ids = d.ord.map(K);
    else if (Array.isArray(d.add) && (d.pos === "head" || d.pos === "tail")){
      const add = d.add.map(K), addS = new Set(add), kept = ci.filter(k => !rm.has(k) && !addS.has(k));
      ids = d.pos === "head" ? [...add, ...kept] : [...kept, ...add];
    }
    if (!ids || ids.length !== d.n || ids.length !== m.size || new Set(ids).size !== ids.length) return null;
    const out = ids.map(k => m.get(k));
    return out.some(x => x === undefined) ? null : out;
  }/*FIN DELTA*/
  // La fila de una clave en la versión "to", armada con los pasos anotados desde "from" ({ v, json }); null si no se puede.
  async function deltaRow(key, to, from){
    if (deltaOff || !from || !(from.v > 0) || !(to > from.v) || to - from.v > DELTA_MAX || (from.json?.length || 0) < DELTA_MIN) return null;
    try {
      const { data: ds, error } = await sb.from("app_state_delta").select("version, d").eq("key", key).gt("version", from.v).lte("version", to).order("version");
      if (error){ if (/PGRST20[0-9]|42P01|42501|does not exist|schema cache|permission/i.test(`${error.code || ""} ${error.message || ""}`)) deltaOff = true; return null; }
      if (!Array.isArray(ds) || ds.length !== to - from.v || ds.some((r, i) => r.version !== from.v + i + 1)) return null;
      let cur = JSON.parse(from.json);
      for (const r of ds){ cur = applyDelta(cur, r.d); if (cur === null) return null; }
      deltaStats.hits++; return { key, version:to, data:cur };
    } catch (e){ console.warn("delta", key, e); return null; }
  }
  const deltaStats = { hits:0, full:0 }; // para revisar desde la consola: RMH.deltaStats
  // Lo último de una clave: con los pasos si se puede; si no, la fila entera.
  async function getRow(key, to){
    const r = await deltaRow(key, to, base.get(key)); if (r) return r;
    deltaStats.full++;
    const { data: row } = await sb.from("app_state").select("key, data, version").eq("key", key).maybeSingle();
    return row;
  }
  // v355: una sola descarga a la vez por clave. El en vivo y la revisión de respaldo (o volver a la app) muchas veces
  // piden la misma fila en el mismo momento y se bajaba dos veces (en los registros del 12/11, más o menos la mitad de
  // las descargas grandes salían repetidas). Si ya se está bajando esa clave (en esa versión o una más nueva), se espera.
  const inflight = new Map(); // clave → { to, p }
  function rowOnce(key, to){
    const f = inflight.get(key); if (f && f.to >= to) return f.p;
    const p = getRow(key, to).catch(e => { console.warn("row", key, e); return null; })
      .finally(() => { if (inflight.get(key)?.p === p) inflight.delete(key); });
    inflight.set(key, { to, p }); return p;
  }
  // ---------- copia en el dispositivo ----------
  // Lo último que vino de la base queda guardado en este dispositivo (IndexedDB, aparte para cada usuario). Al abrir o
  // recargar la app se pide solo la lista de versiones (unos KB) y se bajan únicamente las colecciones que cambiaron
  // desde la última vez. Antes se bajaba la tabla entera (más de 3 MB) cada vez que alguien abría o recargaba la app.
  // Si el navegador no deja usar IndexedDB (modo privado, por ejemplo), se baja todo como antes. Al cerrar sesión se borra.
  const cache = (() => {
    const DB = "rmh-cache", ST = "rows";
    let dbp = null;
    const open = () => dbp || (dbp = new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error("sin IndexedDB"));
      const t = setTimeout(() => rej(new Error("IndexedDB no responde")), 3000);
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(ST)) r.result.createObjectStore(ST, { keyPath:"id" }); };
      r.onsuccess = () => { clearTimeout(t); res(r.result); };
      r.onerror = () => { clearTimeout(t); rej(r.error); };
    }).catch(e => { dbp = null; throw e; }));
    const range = uid => IDBKeyRange.bound(uid + "|", uid + "|\uffff");
    const done = tx => new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = tx.onabort = () => rej(tx.error); });
    return {
      // clave → { v, json } de lo guardado para este usuario
      async read(uid){
        const db = await open(), req = db.transaction(ST).objectStore(ST).getAll(range(uid));
        const rows = await new Promise((res, rej) => { req.onsuccess = () => res(req.result || []); req.onerror = () => rej(req.error); });
        return new Map(rows.filter(r => r && typeof r.json === "string").map(r => [r.key, { v:r.v, json:r.json }]));
      },
      async write(uid, puts, dels){
        const db = await open(), tx = db.transaction(ST, "readwrite"), st = tx.objectStore(ST);
        puts.forEach(([key, v, json]) => st.put({ id:uid + "|" + key, key, v, json }));
        dels.forEach(key => st.delete(uid + "|" + key));
        return done(tx);
      },
      async clear(uid){ const db = await open(), tx = db.transaction(ST, "readwrite"); tx.objectStore(ST).delete(range(uid)); return done(tx); },
    };
  })();
  const cached = new Map(); // clave → versión que quedó guardada en el dispositivo
  let caching = null, cacheOff = false; // cacheOff: este navegador no deja guardar la copia (no se reintenta)
  // Copia al dispositivo lo que cambió en la base desde la última vez (la base de cada clave, no lo que falta guardar).
  function saveCache(){
    const uid = member?.user_id;
    if (!ready || previewing || !uid || cacheOff || caching) return caching || Promise.resolve();
    const puts = [], dels = [];
    base.forEach((b, k) => { if (b.v > 0 && cached.get(k) !== b.v) puts.push([k, b.v, b.json]); });
    cached.forEach((v, k) => { if (!(base.get(k)?.v > 0)) dels.push(k); });
    if (!puts.length && !dels.length) return Promise.resolve();
    caching = cache.write(uid, puts, dels)
      .then(() => { puts.forEach(([k, v]) => cached.set(k, v)); dels.forEach(k => cached.delete(k)); })
      .catch(e => { cacheOff = true; console.warn("saveCache", e); })
      .finally(() => { caching = null; });
    return caching;
  }
  setInterval(saveCache, 30000);
  addEventListener("pagehide", () => saveCache());
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") saveCache(); });

  async function loadAll(){
    // 1) La lista de lo que hay en la base, solo clave y versión. 2) Lo que ya está en el dispositivo con la misma
    // versión se usa de ahí. 3) Se baja solo lo que falta o cambió.
    const { data: list, error } = await sb.from("app_state").select("key, version");
    if (error) throw error;
    let saved = new Map();
    try { saved = await cache.read(member.user_id); } catch (e){ cacheOff = true; console.warn("cache", e); }
    const wanted = wantedFn(), data = [], need = [];
    list.filter(r => wanted(r.key)).forEach(r => {
      const c = saved.get(r.key);
      if (c && c.v === r.version){ try { data.push({ key:r.key, version:c.v, data:JSON.parse(c.json) }); return; } catch (e) {} }
      need.push(r.key);
    });
    // v320: lo que está en el dispositivo con una versión anterior se completa con los pasos anotados.
    const vers = new Map(list.map(r => [r.key, r.version]));
    const viaDelta = await Promise.all(need.map(k => deltaRow(k, vers.get(k), saved.get(k))));
    viaDelta.forEach(r => { if (r) data.push(r); });
    const rest = need.filter((k, i) => !viaDelta[i]); deltaStats.full += rest.length;
    need.length = 0; need.push(...rest);
    for (let i = 0; i < need.length; i += 50){
      const { data: rows, error: e2 } = await sb.from("app_state").select("key, data, version").in("key", need.slice(i, i + 50));
      if (e2) throw e2;
      data.push(...(rows || []));
    }
    cached.clear(); saved.forEach((c, k) => cached.set(k, c.v)); // lo que quedó en el dispositivo: saveCache ordena el resto
    base.clear();
    THREADS = []; // solo las conversaciones que vienen del servidor
    data.sort((a, b) => (a.key.startsWith("s:") ? 0 : 1) - (b.key.startsWith("s:") ? 0 : 1)); // primero los grupos, después sus mensajes
    data.forEach(row => { if (row.key.startsWith("thread:") || row.key.startsWith("chat:") || localKeys().includes(row.key)){ try { applyRow(row); } catch (e){ console.warn("loadAll", row.key, e); } } });
    // Las que todavía no están en la base: su base es el valor inicial (versión 0). Así, si otra persona la crea
    // mientras tanto, lo que se cargó acá se combina en vez de perderse.
    localKeys().forEach(k => { if (!base.has(k) && getLocal(k) !== undefined) base.set(k, { v:0, json:C(enc(getLocal(k))) }); });
    // Las colecciones que todavía no existen en la base se crean con los datos iniciales en el primer guardado.
    lastSeen = ""; dirtySince = Date.now();
  }
  // Lo que llega de otra persona se aplica enseguida, pero la pantalla no se redibuja mientras alguien está
  // cargando algo (una ventana abierta o un formulario a medio escribir): así no se pierde lo que escribió.
  let typingForm = null;
  document.addEventListener("input", e => { const fm = e.target.closest && e.target.closest("#content form"); if (fm) typingForm = fm; });
  // Si al tocar Guardar faltaba un dato, el formulario sigue abierto con lo escrito: no se redibuja (si no, se borraba).
  const hasText = f => [...f.querySelectorAll("input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=submit]):not([type=button]), textarea")].some(x => x.value.trim());
  document.addEventListener("submit", e => { const fm = e.target; typingForm = null; setTimeout(() => {
    if (fm && fm.closest && fm.closest("#content") && document.body.contains(fm) && hasText(fm)){ typingForm = fm; return; }
    if (rerenderPending) scheduleRender(); }, 0); }, true);
  function busy(){
    const f = document.activeElement;
    if (f && f.id === "chatInput" && !document.querySelector("#content aside.drawer")) return false; // el chat se actualiza en vivo; render conserva lo que se está escribiendo
    if (f && f.closest && f.closest("#content") && (/^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName) || f.isContentEditable)) return true;
    if (document.querySelector(".rtedit[data-dirty]")) return true; // texto del pedido sin guardar
    if (document.querySelector("#content aside.drawer, #content .imodal, #jobForm")) return true; // formulario abierto: no se pisa lo cargado
    // Texto seleccionado para copiar: no se pierde (salvo en el chat, que se actualiza en vivo).
    const sel = getSelection(); if (page !== "mensajes" && sel && !sel.isCollapsed && sel.rangeCount && document.getElementById("content")?.contains(sel.getRangeAt(0).commonAncestorContainer)) return true;
    return !!(typingForm && document.body.contains(typingForm));
  }
  function scheduleRender(news){ // news: las claves con datos nuevos de otra persona (no solo quién está conectado)
    if (!ready) return;
    if (busy()){ rerenderPending = true; try { renderNav(); chatNotify(); window.jobPopCheck?.(); if (news) document.dispatchEvent(new CustomEvent("rmh-pending", { detail:{ keys:news } })); } catch (e) {} return; } // el aviso de chat nuevo (y el de trabajo nuevo o corrección) llega igual, aunque estés escribiendo; el botón Actualizar se destaca
    rerenderPending = false; render();
  }
  document.addEventListener("focusout", () => setTimeout(() => { if (rerenderPending) scheduleRender(); }, 150));
  document.addEventListener("click", () => setTimeout(() => { if (rerenderPending) scheduleRender(); }, 200));
  // Presencia: quien tiene la app abierta aparece "Disponible" solo, y desde cuándo está activo.
  let presenceCh = null;
  const since = new Date().toISOString();
  function presence(){
    ONLINE = { [me]:since };
    try {
      const ch = sb.channel("presencia", { config:{ presence:{ key:me } } });
      if (typeof ch.track !== "function") return; // sin soporte (pruebas): solo se ve a sí mismo en línea
      presenceCh = ch;
      ch.on("presence", { event:"sync" }, () => {
        const st = ch.presenceState(), o = {};
        Object.entries(st).forEach(([id, arr]) => { const t = (arr || []).map(x => x.since).filter(Boolean).sort()[0]; if (t) o[id] = t; });
        o[me] = o[me] || since; ONLINE = o; scheduleRender();
      });
      ch.subscribe(status => { if (status === "SUBSCRIBED") ch.track({ since }); });
    } catch (e){ console.error(e); }
  }
  // ---------- en uso o no ----------
  // La app está "en uso" si se ve en pantalla y alguien la tocó (mouse, teclado o toque) en los últimos 10 minutos.
  // Los televisores (rol TV) cuentan siempre como en uso. Si no está en uso (pestaña de fondo, compu o celular que
  // quedó prendido sin nadie), se revisa cada 2 minutos, y las colecciones grandes que escriben los
  // servidores (READONLY de más de 30 KB: publicaciones y mensajes de Meta, Comercial, referentes…) no se bajan con
  // cada cambio: esperan a que vuelva alguien y se traen en ese momento. Lo del equipo (pedidos, notificaciones,
  // publicaciones, avisos, chat) sigue llegando en vivo igual: de eso dependen el sonido, el título que titila y las
  // ventanas emergentes cuando la app está de fondo.
  const IDLE_MS = 10 * 60e3, HEAVY = 30000;
  let lastAct = Date.now(), lastPoll = 0;
  const inUse = () => document.visibilityState === "visible" && (member?.role === "TV" || Date.now() - lastAct < IDLE_MS);
  const heavy = k => READONLY.has(k) && (base.get(k)?.json?.length || 0) > HEAVY;
  function activity(){ const was = inUse(); lastAct = Date.now(); if (!was && inUse()) catchUp(); } // volvió alguien: se trae lo que quedó esperando
  ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "scroll"].forEach(ev => addEventListener(ev, activity, { passive:true, capture:true }));
  // En vivo (v315): se escucha public.app_state_ver, que lleva solo la clave y la versión de cada cambio (unos bytes).
  // Antes se escuchaba app_state y Supabase mandaba la fila entera (hasta 700 KB) a cada app abierta en cada cambio.
  let channel = null, rtOk = false;
  function subscribe(){
    channel = sb.channel("app_state").on("postgres_changes", { event:"*", schema:"public", table:"app_state_ver" }, async p => {
      const key = p.new?.key; if (!key || previewing || !wantedFn()(key)) return;
      if ((base.get(key)?.v || 0) >= (p.new.version || 0)) return;
      if (heavy(key) && !inUse()) return; // grande, de los servidores y sin nadie mirando: se baja cuando vuelva alguien (catchUp)
      const row = await rowOnce(key, p.new.version); // v320: solo lo que cambió, si se puede (v355: sin repetir)
      if (row && applyRow(row)) scheduleRender([key]);
    }).subscribe(status => { rtOk = status === "SUBSCRIBED"; if (rtOk) catchUp(); }); // al (re)conectar se trae lo que llegó mientras tanto
  }
  // La conexión en vivo se corta (celular bloqueado, pestaña en segundo plano, wifi, sesión renovada) y lo que llega
  // durante el corte no se repite. Por eso, además, se revisa qué cambió: con la app en uso, cada 60 s si el en vivo
  // anda (es solo un respaldo; hasta v354 cada 30 s) y cada 10 s si está cortado; sin nadie usándola, cada 2 min; y siempre al volver a la
  // app y al volver internet.
  let catching = null, catchingFull = false; // si ya se está revisando, el que pide “Actualizar” espera a que termine esa revisión
  function catchUp(){
    if (!ready || previewing) return Promise.resolve();
    const full = inUse();
    if (catching && (catchingFull || !full)) return catching;
    if (catching) return catching.then(() => catchUp()); // la revisión en curso dejó lo grande para después: se completa
    lastPoll = Date.now(); catchingFull = full;
    catching = catchUpNow(full).finally(() => { catching = null; });
    return catching;
  }
  async function catchUpNow(full){
    try {
      const { data, error } = await sb.from("app_state").select("key, version");
      if (error && isAuthErr(error)) lostSession();
      if (error || !Array.isArray(data)) return;
      const wanted = wantedFn();
      const stale = data.filter(r => wanted(r.key) && (base.get(r.key)?.v || 0) < r.version && (full || !heavy(r.key))).map(r => r.key);
      if (!stale.length) return;
      const changed = [], vers = new Map(data.map(r => [r.key, r.version]));
      // Si una fila falla, las demás se aplican igual (antes una sola cortaba la revisión y todo se volvía a bajar).
      const add = r => { if (r) try { if (applyRow(r)) changed.push(r.key); } catch (e){ console.warn("catchUp", r.key, e); } };
      // v355: lo que el en vivo ya está bajando no se pide otra vez: se espera esa descarga. Lo demás queda anotado como
      // “bajándose”, así el en vivo que llegue mientras tanto espera esta revisión en vez de bajarlo de nuevo.
      const waits = stale.filter(k => inflight.get(k)?.to >= vers.get(k)).map(k => inflight.get(k).p);
      const todo = stale.filter(k => !(inflight.get(k)?.to >= vers.get(k))), own = new Map();
      todo.forEach(k => { let res; const p = new Promise(r => { res = r; }); own.set(k, { p, res }); inflight.set(k, { to:vers.get(k), p }); });
      const done = (k, r) => { const o = own.get(k); if (!o) return; own.delete(k); o.res(r || null); if (inflight.get(k)?.p === o.p) inflight.delete(k); };
      try {
        // v320: primero, solo lo que cambió (por pasos); lo que no se puede así, la fila entera.
        const viaDelta = await Promise.all(todo.map(k => deltaRow(k, vers.get(k), base.get(k))));
        viaDelta.forEach((r, i) => { if (r){ add(r); done(todo[i], r); } });
        const rest = todo.filter((k, i) => !viaDelta[i]); deltaStats.full += rest.length;
        for (let i = 0; i < rest.length; i += 50){
          const { data: rows } = await sb.from("app_state").select("key, data, version").in("key", rest.slice(i, i + 50));
          (rows || []).forEach(r => { add(r); done(r.key, r); });
        }
      } finally { [...own.keys()].forEach(k => done(k, null)); }
      (await Promise.all(waits)).forEach(add);
      if (changed.length) scheduleRender(changed);
    } catch (e) { console.warn("catchUp", e); }
  }
  const pollEvery = () => !inUse() ? 120e3 : rtOk ? 60e3 : 10e3; // v355: con el en vivo andando, cada 60 s (antes 30 s)
  setInterval(() => { if (Date.now() - lastPoll >= pollEvery() - 500) catchUp(); }, 5000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible"){ lastAct = Date.now(); catchUp(); } });
  addEventListener("online", () => catchUp());
  addEventListener("focus", () => { lastAct = Date.now(); catchUp(); });
  // La sesión se renueva cada hora: la conexión en vivo tiene que usar el token nuevo.
  try { sb.auth.onAuthStateChange((ev, s) => {
    if (s?.access_token && sb.realtime?.setAuth) sb.realtime.setAuth(s.access_token);
    if (ev === "SIGNED_OUT") lostSession();
  }); } catch (e) {}

  // ---------- login ----------
  const $id = id => document.getElementById(id);
  function msg(text, err){ const m = $id("loginMsg"); m.textContent = text; m.className = err ? "err" : "ok"; m.hidden = !text; }
  function setStatus(t){ const w = $id("whoami"); if (w) w.dataset.sync = t; }
  function showLogin(){ $id("login").hidden = false; $id("loginForm").hidden = false; $id("changeForm").hidden = true;
    try { const e = localStorage.getItem(EMAIL_KEY); if (e && !$id("loginEmail").value){ $id("loginEmail").value = e; $id("loginPass").focus(); } } catch (err) {} }
  // Recordar: el usuario (o email) queda guardado en este dispositivo y se le ofrece al navegador guardar la contraseña
  // (así no hay que escribirla cada vez). La sesión además queda abierta hasta tocar “Cerrar sesión”.
  const EMAIL_KEY = "rmh-last-email";
  function rememberLogin(email, password){
    try { if ($id("rememberMe")?.checked) localStorage.setItem(EMAIL_KEY, email); else localStorage.removeItem(EMAIL_KEY); } catch (err) {}
    if ($id("rememberMe")?.checked && window.PasswordCredential && navigator.credentials?.store){
      try { navigator.credentials.store(new PasswordCredential({ id:email, password, name:email })).catch(() => {}); } catch (err) {}
    }
  }

  async function afterLogin(user){
    // Volver a entrar después de que se cortó la sesión: no se recarga nada, se guarda lo que estaba pendiente.
    if (ready && member && authLost){
      if (user.id !== member.user_id){ stashPending(); location.reload(); return; }
      authLost = false; $id("lostBar")?.remove(); $id("login").hidden = true; msg("");
      retryAt = 0; flush(); catchUp(); try { toast("Listo: volviste a entrar. Se está guardando lo que cargaste."); } catch (e) {}
      return;
    }
    msg("Cargando datos…");
    const { data: m, error } = await sb.from("members").select("*").eq("user_id", user.id).maybeSingle();
    if (error || !m || !m.active){ await sb.auth.signOut({ scope:"local" }); showLogin(); msg(error ? "No se pudo conectar. Probá de nuevo." : "Tu usuario no tiene acceso a la app. Pedíselo a un Admin total.", true); return; }
    member = m; me = m.person_id;
    if (m.role !== "Admin total" || m.person_id !== "fede"){ SUGGESTIONS = []; SURVEYS = []; } // v454: no se muestran ni se guardan: son solo de Fede
    try { await loadAll(); }
    catch (e){ console.error(e); showLogin(); msg("No se pudieron cargar los datos. Revisá la conexión y probá de nuevo.", true); return; }
    const pp = PEOPLE.find(x => x.id === me);
    if (!pp){ await sb.auth.signOut({ scope:"local" }); showLogin(); msg("Tu usuario no está en la lista del equipo. Pedile a un Admin total que lo revise.", true); return; }
    viewer = pp; viewer.role = m.role; viewer.mustChange = false; viewer.active = true;
    if (m.perfil) viewer.perfil = m.perfil; else delete viewer.perfil; // v531: Admin digital / Admin administración, como está en la cuenta
    delete viewer.funcMain; if (typeof funcInit === "function") funcInit(); // v552: doble función (la segunda está en la ficha): la que eligió la última vez
    const restored = restorePending(); // lo que no se llegó a guardar la vez anterior (sesión cortada o página cerrada)
    document.querySelectorAll('label[for="viewas"], #viewas').forEach(el => el.hidden = m.role !== "Admin total" || !(typeof VIEW_AS === "object" && me in VIEW_AS)); // “ver como”: Fede (a cualquiera) y Alyssa (solo a Gisella, v298)
    ready = true; subscribe(); presence(); enterApp(); setTimeout(saveCache, 3000);
    if (restored) setTimeout(() => { try { toast(`Se recuperó lo que habías cargado sin guardar (${restored === 1 ? "1 sección" : restored + " secciones"}). Ya se está guardando.`); } catch (e) {} }, 1200);
    checkClock(); if (!clockTimer) clockTimer = setInterval(checkClock, 30 * 60e3);
  }

  // Se entra con el usuario de ingreso (ej. "Alesme"); el email sigue funcionando. Con el usuario, la función del
  // servidor busca la cuenta y devuelve solo la sesión: los emails no salen del servidor.
  async function signIn(who, password){
    if (who.includes("@")) return sb.auth.signInWithPassword({ email:who, password });
    const r = await sb.functions.invoke("admin-users", { body:{ action:"login", username:who, password } });
    if (r.error){ let t = "No se pudo conectar. Probá de nuevo."; try { t = (await r.error.context.json()).error || t; } catch (e) {} return { data:{}, error:{ message:t, mine:true } }; }
    if (!r.data?.session) return { data:{}, error:{ message:"No se pudo conectar. Probá de nuevo.", mine:true } };
    return sb.auth.setSession(r.data.session);
  }
  $id("loginForm").addEventListener("submit", async e => {
    e.preventDefault();
    const email = $id("loginEmail").value.trim(), password = $id("loginPass").value;
    if (!email || !password){ msg("Escribí tu usuario y tu contraseña.", true); return; }
    msg("Entrando…");
    const { data, error } = await signIn(email, password);
    if (error){ msg(error.mine ? error.message : /invalid/i.test(error.message) ? "Usuario o contraseña incorrectos." : /banned/i.test(error.message) ? "Tu usuario está desactivado. Hablá con un Admin total." : "No se pudo entrar: " + error.message, true); return; }
    rememberLogin(email, password);
    $id("loginPass").value = "";
    if (data.user.user_metadata?.must_change){
      $id("loginForm").hidden = true; $id("changeForm").hidden = false; msg("");
      $id("changeHello").textContent = "Entraste con una contraseña provisoria: elegí la tuya para continuar.";
      $id("newPass1").value = ""; $id("newPass2").value = ""; $id("changeErr").hidden = true; return;
    }
    afterLogin(data.user);
  });
  $id("changeForm").addEventListener("submit", async e => {
    e.preventDefault();
    const a = $id("newPass1").value, b = $id("newPass2").value, err = $id("changeErr");
    const fail = t => { err.textContent = t; err.hidden = false; };
    if (a.length < 10) return fail("La contraseña tiene que tener al menos 10 caracteres.");
    if (a !== b) return fail("Las dos contraseñas no coinciden.");
    const { data, error } = await sb.auth.updateUser({ password:a, data:{ must_change:false } });
    if (error) return fail(/different/i.test(error.message) ? "Elegí una contraseña distinta a la provisoria." : "No se pudo guardar: " + error.message);
    await afterLogin(data.user);
    if (ready){ viewer.mustChange = false; resetRequests = resetRequests.filter(id => id !== me); render(); toast("Listo: guardaste tu contraseña. Nadie más la conoce, ni los admins."); }
  });
  $id("forgot").addEventListener("click", async () => {
    const who = $id("loginEmail").value.trim();
    if (!who){ msg("Escribí tu usuario arriba y volvé a tocar “¿Olvidaste tu contraseña?”.", true); return; }
    await sb.functions.invoke("admin-users", { body:who.includes("@") ? { action:"request_reset", email:who } : { action:"request_reset", username:who } }).catch(() => {});
    msg("Listo: si ese usuario existe, avisamos a los admins. Te van a pasar una contraseña provisoria.");
  });
  $id("logout").addEventListener("click", async () => {
    loggingOut = true; await flush(); ready = false;
    // Al salir, este dispositivo deja de recibir los mensajes de esta persona.
    try { const reg = await navigator.serviceWorker?.getRegistration(), sub = await reg?.pushManager?.getSubscription(); if (sub) await sb.from("push_subs").delete().eq("endpoint", sub.endpoint); } catch (e) {}
    try { localStorage.setItem("rmh-navreset", "1"); } catch (e) {} // al volver a entrar, el menú arranca con General y el área de la persona abiertos
    try { if (member?.user_id) await cache.clear(member.user_id); } catch (e) {} // la copia de los datos no queda en el dispositivo
    await sb.auth.signOut({ scope:"local" }); location.reload();
  });

  checkClock();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && Date.now() - clockAt > 5 * 60e3) checkClock(); });
  (async () => {
    const { data } = await sb.auth.getSession();
    // Con la contraseña provisoria sin cambiar, se vuelve a pedir el login.
    if (data.session && !data.session.user.user_metadata?.must_change) afterLogin(data.session.user);
    else { if (data.session) await sb.auth.signOut({ scope:"local" }); showLogin(); }
  })();

  return {
    get me(){ return me; },
    get clockOffset(){ return clockOffset; },
    get previewing(){ return previewing; },
    // Llama a la función del servidor que crea cuentas y cambia contraseñas (solo Admin total).
    async admin(body){
      const { data, error } = await sb.functions.invoke("admin-users", { body });
      if (error){ let t = "No se pudo completar."; try { t = (await error.context.json()).error || t; } catch (e) {} toast(t); return false; }
      return data;
    },
    // Notificaciones push del chat: clave pública del servidor y los dispositivos de cada persona.
    // Guarda ya (sin esperar el segundo de pausa): los mensajes del chat salen al instante.
    flushNow(){ return flush(); },
    deltaStats, // v320: cuántas veces se bajó solo lo que cambió (hits) y cuántas la fila entera (full)
    // GIFs y stickers (función "integraciones" de Supabase: las claves quedan en el servidor).
    async integ(body){
      if (previewing && !["gifs", "stickers", "preview_send", "tendencias"].includes(body.action)) return { ok:false, error:"No disponible en la vista previa" };
      const { data, error } = await sb.functions.invoke("integraciones", { body });
      if (error){ let t = "No se pudo conectar. Probá de nuevo."; try { t = (await error.context.json()).error || t; } catch (e) {} return { ok:false, error:t }; }
      return data || { ok:false, error:"Sin respuesta" };
    },
    // Material adjunto de los pedidos: archivos privados del equipo (bucket "material" de Supabase Storage).
    async upload(path, file){
      if (previewing) return { ok:false, error:"No disponible en la vista previa" };
      const { error } = await sb.storage.from("material").upload(path, file, { contentType:file.type || "application/octet-stream", upsert:false });
      return error ? { ok:false, error:/size|large|exceed/i.test(error.message) ? "El archivo supera 15 MB" : "No se pudo subir el archivo" } : { ok:true };
    },
    async fileUrl(path, name){ const { data, error } = await sb.storage.from("material").createSignedUrl(path, 600, name ? { download:name } : undefined); return error ? null : data?.signedUrl || null; },
    async fileDel(path){ const { error } = await sb.storage.from("material").remove([path]); return !error; },
    // Ventas que llegan por correo (función «ventas-correo» y lugar privado «ventas»): solo Fede.
    correo:{
      ok:() => ready && !previewing && !authLost && isFede(),
      async call(action){ const { data, error } = await sb.functions.invoke("ventas-correo", { body:{ action } }); if (error){ let t = "No se pudo conectar. Probá de nuevo."; try { t = (await error.context.json()).error || t; } catch (e) {} return { ok:false, error:t }; } return data || { ok:false, error:"Sin respuesta" }; },
      async list(){ const { data, error } = await sb.storage.from("ventas").list("", { limit:200, sortBy:{ column:"name", order:"asc" } }); if (error) throw error; return data.map(x => x.name).filter(n => /\.(xlsx|pdf)$/i.test(n)); },
      async get(n){ const { data, error } = await sb.storage.from("ventas").download(n); if (error) throw error; return data; },
      // La venta completa de cada día (dias/AAAA-MM-DD.json.gz) y el maestro de productos, comprimidos.
      async names(){ const { data, error } = await sb.storage.from("ventas").list("dias", { limit:1000, sortBy:{ column:"name", order:"desc" } }); if (error) throw error; return data.map(x => x.name.replace(/\.json\.gz$/, "")); }, // días (AAAA-MM-DD), meses (mes-AAAA-MM), series (serie-AAAA-MM) y maestro
      async days(){ return (await this.names()).filter(d => /^\d{4}-\d\d-\d\d$/.test(d)); },
      async read(n){ const f = n + ".json.gz", L = await sb.storage.from("ventas").list("dias", { limit:5, search:f }); if (L.error) throw L.error; if (!L.data.some(x => x.name === f)) return null; // solo null si de verdad no está
        const { data, error } = await sb.storage.from("ventas").download("dias/" + f); if (error) throw error; return JSON.parse(await new Response(data.stream().pipeThrough(new DecompressionStream("gzip"))).text()); },
      async write(n, o){ const z = await new Response(new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream("gzip"))).blob(); const { error } = await sb.storage.from("ventas").upload(`dias/${n}.json.gz`, new Blob([z], { type:"application/gzip" }), { upsert:true, contentType:"application/gzip", cacheControl:"0" }); if (error) throw error; },
      async del(L){ const { error } = await sb.storage.from("ventas").remove(L); return !error; },
      // ¿Ya quedó guardado en la base? Recién ahí se borra el archivo.
      async saved(key, at){ for (let i = 0; i < 10; i++){ await flush(); const { data } = await sb.from("app_state").select("at:data->>at").eq("key", key).maybeSingle(); if (data?.at === at) return true; await new Promise(r => setTimeout(r, 1500)); } return false; },
    },
    // Sesión actual (para pedirle a las funciones de Vercel que actualicen datos, por ejemplo los mensajes de las cuentas).
    catchUp(){ return catchUp(); },
    // El botón Actualizar ya redibujó con lo último: no queda nada pendiente para redibujar.
    refreshed(){ rerenderPending = false; },
    async token(){ const { data } = await sb.auth.getSession(); return data?.session?.access_token || null; },
    async pushKey(){ const { data, error } = await sb.functions.invoke("chat-push", { method:"GET" }); return error ? null : data?.key || null; },
    async pushSave(sub){ if (!me || previewing) return false; const { error } = await sb.from("push_subs").upsert({ endpoint:sub.endpoint, person_id:me, sub }); return !error; },
    async pushDel(endpoint){ await sb.from("push_subs").delete().eq("endpoint", endpoint); },
    async changePassword(oldPass, newPass){
      const { data: u } = await sb.auth.getUser();
      const { error: e1 } = await sb.auth.signInWithPassword({ email:u.user.email, password:oldPass });
      if (e1) return "La contraseña actual no es correcta.";
      const { error } = await sb.auth.updateUser({ password:newPass });
      return error ? "No se pudo cambiar: " + error.message : null;
    },
    // "Ver como": mientras se mira el sitio como otra persona, no se guarda nada.
    async viewAs(id, then){
      if (id === me){ if (previewing){ try { await loadAll(); } catch (e) {} previewing = false; } }
      else if (!previewing){ await flush(); previewing = true; }
      then();
    },
    flush,
  };
})();
// Visible para index.html (window.RMH): GIFs, stickers, envío inmediato del chat y notificaciones lo usan.
window.RMH = RMH;
