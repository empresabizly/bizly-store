# BIZLY STORE — Documento de traspaso

Actualizado: 30 de diciembre de 2026. Fundador no técnico, hispanohablante: explicar siempre en pasos cortos.

## Qué es
Plataforma donde cada emprendedor crea su tienda en línea y recibe pedidos por WhatsApp.
React + TypeScript + Vite + Tailwind, Firebase plan Spark (gratis, proyecto `bizly-store`), Cloudinary (fotos) y
Cloudflare Pages (alojamiento). Costo de infraestructura: $0. No usar Blaze.

## Dónde está cada cosa
- `src/config/plans.ts`: precios, límites, días de prueba y lo que promete cada plan.
- `src/config/design.ts`: los 8 diseños, letras, fondos, encabezados y qué plan pide cada opción.
- `src/pages/Store.tsx` y `src/store/`: la tienda pública (menú, portada, colecciones, producto, carrito, pie).
- `functions/tienda/`: foto y nombre de la tienda al compartir el enlace por WhatsApp (solo en Cloudflare).
- `src/pages/DesignStudio.tsx`: estudio de diseño con vista previa en vivo.
- `src/pages/Plans.tsx`: elegir plan, pagar y mandar comprobante.
- `src/pages/Admin.tsx`: pagos por revisar, datos de cobro, códigos y activación manual.
- `src/pages/Legal.tsx`: privacidad, términos y devoluciones.
- `firestore.rules`: seguridad. **Hay que pegarlas a mano en Firebase cada vez que cambien.**
- `pruebas/`: pruebas de las reglas; corren solas en GitHub con cada cambio.

## Cómo funcionan los planes
- Los límites están activos (`ENFORCE_PLAN_LIMITS = true`).
- Prueba gratis de 14 días del plan Emprendedor, una vez por negocio, sin tarjeta.
- El pago es manual: el cliente paga, manda comprobante y el administrador activa. Los datos de cobro se escriben en el
  panel de administrador, nunca en el código (este repositorio es público).
- Al vencer un plan la tienda vuelve a Gratis; el diseño guardado no se borra y regresa al renovar.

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
"confianza". No prometer en los planes funciones que no existen (por eso se quitó "dominio propio").

## Después del lanzamiento
Cobro automático, dominio propio por negocio, precio o inventario distinto por talla, login con Google, exportar pedidos.
