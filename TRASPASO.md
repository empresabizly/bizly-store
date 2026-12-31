# BIZLY STORE — Documento de traspaso

Actualizado: 30 de diciembre de 2026. Fundador no técnico, hispanohablante: explicar siempre en pasos cortos.

## Qué es
Plataforma donde cada emprendedor crea su tienda en línea y recibe pedidos por WhatsApp.
React + TypeScript + Vite + Tailwind, Firebase plan Spark (gratis, proyecto `bizly-store`), Cloudinary (fotos) y
Cloudflare Pages (alojamiento). Costo de infraestructura: $0. No usar Blaze.

## Dónde está cada cosa
- `src/config/plans.ts`: precios, límites, días de prueba y lo que promete cada plan.
- `src/config/design.ts`: los 8 diseños, letras, fondos, encabezados y qué plan pide cada opción.
- `src/pages/Store.tsx`: solo conecta las piezas de la tienda pública. Datos en `src/store/useStoreData.ts`, carrito y pedido en `src/store/useCart.ts`, secciones en `src/store/sections/`.
- `src/config/recipes.ts`: recetas de los 4 motores (Fashion, Food, Restaurante, Business) y los 8 diseños de BIZLY STUDIO. `resolveRecipe()` decide cuál ve el público según el plan.
- `src/config/studio.ts`: catálogo de composiciones, tarjetas, tonos y estilo; `normalize()` repara configuraciones dañadas. `src/config/fonts.ts`: tipografías.
- `src/pages/Studio.tsx` y `src/studio/`: editor BIZLY STUDIO (plan Negocio). Se guarda en `businesses/{id}.studio`; no necesita reglas nuevas de Firestore.
- Para agregar una composición: componente en `src/store/sections/`, clave en `studio.ts` y miniatura en `src/studio/wireframes.ts`.
- `functions/[[path]].js` y `functions/_tienda.js`: foto y nombre de la tienda al compartir el enlace por WhatsApp (solo en Cloudflare).
- `src/config/site.ts`: enlaces de las tiendas, palabras reservadas y dominios de la plataforma.
- `src/components/PanelLayout.tsx`: marco del panel del dueño (menú lateral).
- `src/pages/StoreLink.tsx`: enlace, código QR y dominio propio.
- `src/pages/DesignStudio.tsx`: estudio de diseño con vista previa en vivo.
- `src/pages/Plans.tsx`: elegir plan y pagar con Mercado Pago (única forma de pago).
- `src/pages/Admin.tsx`: estado y pagos de Mercado Pago, crecimiento, códigos y activación manual.
- `src/pages/Legal.tsx`: privacidad, términos y devoluciones.
- `firestore.rules`: seguridad. **Hay que pegarlas a mano en Firebase cada vez que cambien.**
- `pruebas/`: pruebas de las reglas; corren solas en GitHub con cada cambio.

## Cómo funcionan los planes
- Productos: Gratis 10, Básico 60, Emprendedor 200, Negocio 500. Fotos por producto: 2, 5, 6 y 8. Ninguno es ilimitado porque
  todo corre en servidores gratis. Las fotos se achican en el teléfono antes de subirse (`src/cloudinary/shrink.ts`).
- Los límites están activos (`ENFORCE_PLAN_LIMITS = true`).
- Prueba: 7 días del diseño del plan Básico, una vez por negocio, sin tarjeta, al subir 3 productos. Conserva los topes de
  productos y fotos de Gratis para que nadie llene los servidores y se lo quede (`isTrial` en `plans.ts`).
- Los planes se cobran **solo** con Mercado Pago (ver abajo); no hay transferencias directas ni comprobantes. Mientras falte
  alguna de sus dos claves, la página avisa que el pago se abre pronto y el panel de administrador dice cuál falta.
- Al vencer un plan la tienda vuelve a Gratis; el diseño guardado no se borra y regresa al renovar.

## Entrar con Google
- `src/components/GoogleButton.tsx`, en registro e inicio de sesión. Necesita en Firebase → Authentication: el proveedor Google
  encendido y `store.bizlystudio.com` en Dominios autorizados. Con el mismo correo entra a la misma cuenta de antes.

## Cobros con Mercado Pago
- El cliente toca "Pagar", paga en Mercado Pago y el plan se activa solo. Con efectivo se activa al acreditarse.
- No es cargo recurrente: se paga por mes y no se renueva solo. El precio siempre sale de `src/config/plans.ts`.
- `functions/_pagos.js` hace todo; `functions/_firebase.js` escribe en Firestore; `functions/api/` tiene `pagar`,
  `confirmar-pago` (cuando el cliente regresa) y `mercadopago` (aviso automático).
- Cada pago queda en la colección `payments`; solo el administrador la ve, en su panel. Si dice
  `sin_tienda`, la tienda ya no existía: hay que devolver ese dinero.
- Una devolución total en Mercado Pago quita el tiempo de ese pago sola.
- Claves en Cloudflare Pages → bizly-store → Settings → Variables and Secrets → Production, las dos de tipo **Secret**, y
  después volver a publicar: `MP_ACCESS_TOKEN` (Access Token de producción) y `FIREBASE_SERVICE_ACCOUNT` (el archivo JSON
  completo de Firebase → Configuración del proyecto → Cuentas de servicio, proyecto `bizly-store`). Nunca van en el código.
- Las reglas de Firestore no cambian.

## Catálogo guardado
- La tienda pide sus productos a `functions/api/catalogo.js`, que los guarda en Cloudflare: una visita gasta 2 lecturas de
  Firestore y no una por producto. Solo guarda en dominios propios; en `pages.dev` siempre lee de Firestore.
- En el panel, productos y categorías se cambian **solo** con `src/data/catalog.ts`, que avisa del cambio con `catalogAt`. Si se
  edita algo a mano en Firebase, la tienda lo muestra a las 6 horas o al guardar cualquier producto.

## App instalable 
- `/app` explica e instala Bizly Store desde el navegador (`src/pages/AppPage.tsx`, textos en `src/marketing/app.ts`). También se
  ofrece en el panel, al terminar de crear la tienda, en el menú y en la portada (`src/components/InstallApp.tsx`).
- `public/manifest.json`: la app abre `/dashboard`. No cambiar su `id`, o los celulares la toman por otra app.
- Al salir en Google Play: poner su enlace en `PLAY_URL` (`src/utils/install.ts`).

## Enlaces y dominios
- Enlace corto: `dominio/mi-tienda` (el anterior `/tienda/mi-tienda` sigue funcionando). No se cambia después de crearlo.
- Dominio propio (plan Negocio): el dueño lo escribe en "Enlace y dominio" y agrega un CNAME; el administrador lo da de
  alta en Cloudflare → Pages → Custom domains y luego toca "conectar" en su panel. Solo con `www` u otro prefijo.
- Si se compra un dominio para la plataforma, agregarlo a `PLATFORM` en `src/config/site.ts` y `functions/_tienda.js`.

## Publicar en Cloudflare Pages
1. Workers & Pages → Create → Pages → Connect to Git → `empresabizly/bizly-store`.
2. Build command `npm run build`, output `dist`, variable `NODE_VERSION` = `20`.
3. Opcional, para borrar fotos viejas de Cloudinary: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
4. Firebase → Authentication → Settings → Authorized domains: agregar el dominio nuevo.
5. Firebase → Firestore → Reglas: pegar `firestore.rules` y publicar.

## Activar al administrador (una vez)
Con tu cuenta abierta, entra a `/dashboard/admin` y copia tu código. En Firestore crea la colección `admins`, un documento
con ese código como ID y un campo `activo` = true.

## Reglas de trabajo
La tienda pública debe verse como una tienda en línea profesional (tipo Shopify o Wix), nunca como catálogo genérico: la foto
manda, sin emojis en la interfaz, sin tarjetas con sombra.
No inventar reseñas, estrellas, "envío gratis" ni nada que no se pueda garantizar. Diseño profesional, sin tarjetas de
"confianza". No prometer en los planes funciones que no existen.

## Después del lanzamiento
Cargo recurrente, conexión automática de dominios, precio o inventario distinto por talla, login con Google, exportar pedidos.

## Crecimiento (diciembre 2026)
- **Carga por partes** (`src/App.tsx`): portada y guías van en el archivo principal; la tienda (`pages/Store`) y todo lo que pide
  cuenta (`src/Panel.tsx`) se bajan aparte. `Panel` se elige por dirección, no con `<Route>`: sus rutas son completas.
- **Páginas para Google**: `src/marketing/pages.ts` (contenido) y `scripts/prerender.mjs` (las escribe al compilar, con
  `sitemap.xml`). La portada queda en `dist/inicio.html` y la entrega `functions/[[path]].js`; `index.html` es la base de tiendas y panel.
- **Tiendas de ejemplo**: `src/demos/data.ts`, en `/ejemplos/<giro>`. No leen ni escriben en Firebase. Fotos propias en `public/demos`.
- **Crear tienda**: `src/pages/Onboarding.tsx`, 6 pasos con borrador guardado en el teléfono. La tienda nace al terminar el 4.
- **Consejos del panel**: `src/growth/advice.ts`. Solo reglas sobre datos reales de la tienda.
- **Invitaciones**: `src/growth/referrals.ts` y `/dashboard/invitar`. Código = enlace de la tienda (`/registro?invita=mi-tienda`).
  Sin recompensa hasta que se decida cuál y con qué condición.
- **Embudo**: `src/growth/metrics.ts` suma en `metrics/<día>`; se ve en el panel de administrador, sección Crecimiento.
- **Topes en el servidor**: `productCount` y `lastProductId` del negocio cambian junto con cada alta o baja, y `firestore.rules`
  rechaza lo que pase del plan. Si cambias un tope, cámbialo en `plans.ts` y en las reglas (`pruebas/crecimiento.test.mjs` avisa).
- **Al publicar esta versión hay que pegar las reglas nuevas**: primero la app y luego las reglas. Sin ellas no se activan la
  prueba de 7 días, las invitaciones ni el embudo; lo demás sigue igual.

## Decisiones comerciales pendientes
- Si Studio será un plan aparte (hoy viene en Negocio, $299) y si Emprendedor ($129) se queda.
- Recompensa por invitar: cuál, cuánto dura y qué condición la activa.
- Entrar con Google: hay que encenderlo en Firebase.
