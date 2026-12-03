/* Kit Tendencias · datos de ejemplo para la demo (demo.html). Imitan lo que devuelve la función "kit-tendencias",
   con imágenes dibujadas acá mismo (no hacen falta internet ni Meta). En la app de verdad esto no se usa. */
(function(){
const COL = ["#0ea5e9","#f97316","#22c55e","#e11d48","#a855f7","#eab308","#14b8a6","#6366f1","#ef4444","#84cc16","#ec4899","#06b6d4"];
// Imagen de ejemplo: un rectángulo de color con un texto (SVG en data URI).
const pic = (txt, i, w = 800, h = 1000) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${COL[i % COL.length]}"/><stop offset="1" stop-color="#0f172a"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><text x="50%" y="50%" fill="#fff" font-family="Arial" font-weight="700" font-size="${Math.round(w / 11)}" text-anchor="middle" dominant-baseline="middle">${txt}</text></svg>`);
const daysAgo = (n, h = 12) => { const d = new Date(Date.now() - n * 864e5); d.setUTCHours(h, 0, 0, 0); return d.toISOString(); };
const nota = (k, i, t, x, src, cc, chain, lang = "es") => ({ t, u:`https://ejemplo.com/${k}/${i}`, x, img:pic(chain || src, i, 1280, 720), d:daysAgo(i * 2 + 1), src, lang, chain, cc, ...(lang !== "es" ? { tr:true } : {}) });
const groups = [
  { k:"super", items:[
    nota("super", 0, "Pão de Açúcar lanza su campaña de Navidad con ilustraciones hechas a mano", "La campaña recorre la mesa navideña con piezas gráficas en tonos dorados.", "Propmark", "BR", "Pão de Açúcar", "pt"),
    nota("super", 1, "Waitrose presenta su nuevo packaging de marca propia para las fiestas", "Etiquetas minimalistas con un solo color por categoría.", "The Dieline", "GB", "Waitrose", "en"),
    nota("super", 2, "OXXO renueva su cartelería de verano con colores saturados", "Afiches con tipografía gruesa y precios gigantes.", "Roastbrief", "MX", "OXXO"),
    nota("super", 3, "Mercadona estrena campaña de producto fresco en vía pública", "", "Creativos Online", "ES", "Mercadona"),
    nota("super", 4, "Albert Heijn rediseña su identidad visual", "Nuevo logo, nueva tipografía y una paleta más cálida.", "BP&O", "NL", "Albert Heijn", "en"),
    nota("super", 5, "Whole Foods lanza edición limitada de bolsas navideñas", "", "Campaigns of the World", "US", "Whole Foods", "en"),
  ]},
  { k:"insp", items:[
    nota("insp", 6, "Un supermercado concepto en Tokio con góndolas de madera", "La señalética usa íconos simples y mucho espacio en blanco.", "Retail Design Blog", "WW", "", "en"),
    nota("insp", 7, "Monoprix y su marca propia con frases divertidas en los envases", "", "The Dieline", "FR", "Monoprix", "en"),
    nota("insp", 8, "St. Marche estrena tienda con cartelería escrita a mano", "", "Promoview", "BR", "St. Marche", "pt"),
    nota("insp", 9, "Packaging de verano para helados de marca propia", "Colores pastel y fotos de fruta.", "Packaging of the World", "WW", "", "en"),
  ]},
  { k:"vis", items:[0, 1, 2, 3].map(i => nota("vis", 10 + i, "Pieza de campaña " + (i + 1), "", "Campaigns of the World", "WW", "", "en")) },
  { k:"pins", items:Array.from({ length:12 }, (_, i) => ({ t:"Afiche de ofertas " + (i + 1), u:"https://www.pinterest.com/pin/" + (1000 + i), x:"", img:pic("Pin " + (i + 1), i + 3, 600, 900), d:daysAgo(i), src:"Pinterest", lang:"es", chain:"", cc:"WW" })) },
];
const CAPS = ["¡Ofertas de Navidad! Hasta 30% de descuento en pan dulce y sidras 🎄", "Receta fácil: ensalada de verano con frutas frescas de estación 🍓", "SORTEO 🎁 Seguinos y etiquetá a 2 amigos para ganar una canasta navideña",
  "Llegaron los productos de nuestra marca propia, calidad de siempre", "Black Friday: precios imbatibles en toda la tienda", "Nuevo local en el centro: te esperamos con ofertas de apertura",
  "Delivery gratis en tu primera compra online desde la app", "Menú navideño: cómo preparar el clericó perfecto", "Pagá con tarjeta y llevá 12 cuotas sin intereses", ""];
const posts = (seed, n, fol, tipos) => Array.from({ length:n }, (_, i) => { const j = seed + i, likes = Math.round(fol * (0.004 + ((j * 37) % 23) / 1000)), type = tipos[j % tipos.length];
  return { img:pic(type, j, 800, 1000), link:"https://www.instagram.com/p/EJEMPLO" + j + "/", ts:daysAgo(i * 3 + (seed % 3), 13 + (j % 6)), type, cap:CAPS[j % CAPS.length], likes, comments:Math.round(likes / 18) }; });
const internacional = { updated:daysAgo(0, 9), accounts:{
  paodeacucar:{ name:"Pão de Açúcar", u:"paodeacucar", cc:"BR", fol:1500000, err:null, posts:posts(1, 6, 1500000, ["Post", "Carrusel"]) },
  waitrose:{ name:"Waitrose", u:"waitrose", cc:"GB", fol:420000, err:null, posts:posts(7, 5, 420000, ["Carrusel", "Post"]) },
  mercadona:{ name:"Mercadona", u:"mercadona", cc:"ES", fol:900000, err:null, posts:posts(13, 5, 900000, ["Post"]) },
  traderjoes:{ name:"Trader Joe's", u:"traderjoes", cc:"US", fol:2400000, err:null, posts:posts(19, 4, 2400000, ["Post", "Carrusel"]) },
  monoprix:{ name:"Monoprix", u:"monoprix", cc:"FR", fol:310000, err:null, posts:posts(25, 4, 310000, ["Carrusel"]) },
  jumbochile:{ name:"Jumbo", u:"jumbochile", cc:"CL", fol:null, err:"Instagram tardó demasiado", posts:[] },
}};
const nacional = { updated:daysAgo(0, 15), accounts:{
  casarica:{ name:"Casa Rica", u:"casaricapy", fol:120000, err:null, posts:posts(31, 9, 120000, ["Post", "Reel", "Carrusel"]) },
  real:{ name:"Real", u:"cadenareal", fol:85000, err:null, posts:posts(41, 7, 85000, ["Reel", "Post"]) },
  luisito:{ name:"Luisito", u:"hipermercadosluisitopy", fol:310000, err:null, posts:posts(51, 10, 310000, ["Post", "Reel"]) },
  pueblo:{ name:"Pueblo", u:"hiperpueblo", fol:60000, err:null, posts:posts(61, 6, 60000, ["Carrusel", "Post"]) },
  arete:{ name:"Areté", u:"aretesupermercados", fol:45000, err:null, posts:posts(71, 5, 45000, ["Post"]) },
  kingo:{ name:"Kingo", u:"kingosupermercados", fol:null, err:"No se encontró la cuenta", posts:[] },
}};
window.KIT_EJEMPLO = { groups, internacional, nacional };
// api de ejemplo: responde como la función del servidor, con una pequeña espera.
window.apiEjemplo = body => new Promise(res => setTimeout(() => {
  if (body.accion === "tendencias") res({ ok:true, groups, at:Date.now() - 40 * 60e3 });
  else if (body.accion === "competencia") res({ ok:true, internacional, nacional });
  else if (body.accion === "competencia_actualizar") res({ ok:true, summary:{} });
  else res({ ok:false, error:"Acción desconocida" });
}, 250));
})();
