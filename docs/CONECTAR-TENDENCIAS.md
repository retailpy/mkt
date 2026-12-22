# Tendencias y competencia de supermercados: cómo traerlas a tu app

Para quien maneja la otra app (o su programador, o la IA con la que se programa).
La información sale de **Retail MKT Hub**, la app de Marketing de Retail S.A.

> **Estado al 22/12/2026: la dirección todavía no está activa.** Este documento es el acuerdo de cómo va a funcionar.
> Marketing avisa cuando esté lista y entrega la clave. Mientras tanto se puede armar la pantalla con el ejemplo del punto 4.

## 1. Qué vas a recibir

| Bloque | Qué trae | De dónde sale | Cada cuánto cambia |
|---|---|---|---|
| `nacional` | Qué publican en Instagram 10 cadenas de Paraguay: Casa Rica, Real, Luisito, Pueblo, Areté, Los Jardines, Fortis, SuperMás, Kingo y Plub | Instagram | 2 veces por día (cerca de las 7 y las 13 h) |
| `internacional` | Lo mismo de 19 supermercados de afuera: Pão de Açúcar, Carrefour Brasil, Mercadona, Whole Foods, Trader Joe's, Tesco, Waitrose, Lidl, Jumbo y otros | Instagram | 2 veces por día (cerca de las 7 y las 13 h) |
| `estrategias` | Qué está haciendo cada grupo: temas, formatos, días que mejor funcionan, uso de precios e ideas | Se calcula con las publicaciones | Junto con las publicaciones |
| `tendencias` | Notas sobre campañas, redes, punto de venta y packaging, en español y con su link | Medios de marketing y diseño | Cuando el equipo abre Tendencias en Retail MKT Hub; puede tener algunos días |

**Solo lectura:** tu app puede leer estos datos, pero no cambiar nada en Retail MKT Hub.
No se comparten mensajes de clientes, chats, usuarios ni datos internos.

## 2. Cómo se conecta

1. Pedile la clave a Marketing. Que te la pasen por un medio seguro, no por un chat grupal ni por correo.
2. Guardala en **el servidor** de tu app, como variable de entorno `RETAIL_MKT_KEY`.
3. Desde el servidor, pedí los datos a esta dirección:

```
GET https://retailmkt.vercel.app/api/referentes?set=export&dias=30
Authorization: Bearer <la clave>
```

4. Guardá la respuesta en tu app durante 1 hora y mostrá esa copia. No hace falta consultar más seguido.
5. Tu pantalla le pide los datos a tu servidor, nunca directo a Retail MKT Hub.

`dias` puede ser `7` o `30`. Si no se manda, vale 30.

> **Importante:** la clave no puede estar en el código que se abre en el navegador o el celular, ni en GitHub.
> Cualquiera que la vea podría usarla. Si se filtra, avisá a Marketing para cambiarla.

## 3. Código de ejemplo (servidor, Node 18 o más nuevo)

```js
const URL_DATOS = "https://retailmkt.vercel.app/api/referentes?set=export&dias=30";
let copia = null, hora = 0;

export async function traerTendencias() {
  if (copia && Date.now() - hora < 60 * 60 * 1000) return copia; // copia de hasta 1 hora
  try {
    const r = await fetch(URL_DATOS, {
      headers: { Authorization: `Bearer ${process.env.RETAIL_MKT_KEY}` },
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) throw new Error(`Retail MKT Hub respondió ${r.status}`);
    const datos = await r.json();
    if (!datos.ok) throw new Error(datos.error || "Respuesta sin datos");
    copia = datos; hora = Date.now();
    return copia;
  } catch (e) {
    if (copia) return copia; // si falla, se sigue mostrando lo último
    throw e;
  }
}
```

En un hosting sin servidor fijo (Vercel, Netlify), esa copia en memoria se pierde seguido: conviene guardarla en la base o en el caché del hosting.

## 4. Cómo viene la respuesta

Ejemplo recortado. **Los números y textos son inventados**, solo muestran la forma.

```json
{
  "ok": true,
  "version": 1,
  "periodo": { "desde": "2026-11-23", "hasta": "2026-12-22", "dias": 30 },
  "nacional": {
    "actualizado": "2026-12-22T16:24:26.016Z",
    "cadenas": [
      {
        "id": "ejemplo",
        "nombre": "Súper Ejemplo",
        "instagram": "superejemplo",
        "pais": "PY",
        "seguidores": 100000,
        "cantidad": 24,
        "interaccion_promedio": 350,
        "tasa": 0.35,
        "error": null,
        "publicaciones": [
          {
            "fecha": "2026-12-20T18:50:35+0000",
            "tipo": "Reel",
            "texto": "Texto de la publicación",
            "resumen": "Un reel sobre ofertas, muestra precios.",
            "imagen": "https://...",
            "link": "https://www.instagram.com/reel/...",
            "me_gusta": 400,
            "comentarios": 20
          }
        ]
      }
    ]
  },
  "internacional": { "actualizado": "...", "cadenas": [] },
  "estrategias": {
    "nacional": {
      "temas": [{ "nombre": "Ofertas y precios", "publicaciones": 80, "interaccion_promedio": 210 }],
      "formatos": [{ "nombre": "Reel", "publicaciones": 60, "interaccion_promedio": 480 }],
      "dias": [{ "nombre": "Viernes", "publicaciones": 40, "interaccion_promedio": 390 }],
      "porcentaje_con_precio": 45,
      "analisis": ["La más activa fue Súper Ejemplo: 24 publicaciones."],
      "ideas": ["Probar más reels: es lo que más interacción le da a la competencia."]
    },
    "internacional": { "temas": [], "formatos": [], "dias": [], "porcentaje_con_precio": 0, "analisis": [], "ideas": [] }
  },
  "tendencias": {
    "actualizado": "2026-12-19T18:18:28.000Z",
    "notas": [
      {
        "grupo": "supermercados",
        "titulo": "Título de la nota",
        "resumen": "De qué se trata",
        "cadena": "",
        "pais": "BR",
        "medio": "Nombre del medio",
        "fecha": "2026-12-04T19:14:23.000Z",
        "imagen": "https://...",
        "link": "https://..."
      }
    ]
  }
}
```

**Qué significan los campos menos obvios**

- `interaccion_promedio`: me gusta + comentarios, en promedio por publicación.
- `tasa`: de cada 100 seguidores, cuántos reaccionaron por publicación. Sirve para comparar cadenas grandes y chicas.
- `resumen`: de qué trata la publicación, en una frase. Se arma sola, a partir del texto.
- `grupo`: `supermercados`, `redes`, `inspiracion` o `visuales`.
- `pais`: código de dos letras (`PY`, `BR`, `ES`…); `WW` es "varios países".
- `null` significa "no hay dato". No lo muestres como cero.

## 5. Qué pantallas conviene armar

1. **Competencia nacional:** cadenas ordenadas por `tasa`, cada una con la publicación que mejor le funcionó.
2. **Competencia internacional:** igual, con la bandera del país.
3. **Estrategias:** frases de `analisis` arriba, `ideas` al lado, y temas y formatos en barras.
4. **Tendencias:** tarjetas con foto, título, medio y link a la nota.

En todas, mostrá la fecha de `actualizado`, para que se sepa de cuándo son los datos.

## 6. Cuidados

- **Las fotos de Instagram vencen a los pocos días.** Usá siempre las de la última respuesta. Si una no carga, mostrá un recuadro con el nombre de la cadena.
- **Mantené el link** a la publicación o nota original y el nombre de la cadena o del medio.
- **Es para uso interno.** No lo publiques en una página abierta: las fotos y textos son de cada cadena o medio.
- **Mostrá los textos como texto**, no como HTML: vienen de afuera.
- **Las estrategias son una lectura de lo que se publica en Instagram.** No muestran ventas, alcance, inversión en publicidad ni otras redes. El tema se reconoce por palabras del texto, así que puede haber errores.
- **De cada cadena de Paraguay se guardan hasta 30 publicaciones.** Las que publican mucho pueden no llegar a cubrir los 30 días; para comparar cuánto publica cada una, usá `dias=7`.
- **De las cadenas de afuera hay menos datos:** hasta 8 publicaciones por cadena y sin reels. Por eso no conviene comparar los formatos de `nacional` con los de `internacional`.

## 7. Si algo falla

| Respuesta | Qué pasa | Qué hacer |
|---|---|---|
| `401` | La clave falta o está mal | Revisá `RETAIL_MKT_KEY` y volvé a publicar tu app |
| `400` | `dias` no es 7 ni 30 | Corregí la dirección |
| `500` | Falló Retail MKT Hub | Mostrá la última copia, probá más tarde y, si sigue, avisá a Marketing |
| `error` con texto en una cadena | Instagram no dejó leer esa cuenta | Mostrá "sin datos" en esa cadena; las demás siguen bien |

## 8. Lista para terminar

- [ ] Marketing avisó que la dirección está activa.
- [ ] La clave está solo en el servidor.
- [ ] La app guarda una copia y la usa si la conexión falla.
- [ ] Se ven la fecha de actualización y los links originales.
- [ ] Solo entra gente autorizada.
