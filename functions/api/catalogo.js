// Productos y categorías de una tienda, guardados en Cloudflare.
//
// Sin esto cada visita leería todos los productos de Firestore (500 productos =
// 500 lecturas, de 50,000 gratis al día para todas las tiendas). Aquí una visita
// cuesta una lectura: la del negocio, que trae `catalogAt`, la hora del último
// cambio de su catálogo (ver src/data/catalog.ts). Mientras no cambie se entrega
// la copia guardada, así que el dueño ve sus cambios al instante.
//
// La respuesta de Firestore se pasa tal cual y la convierte el navegador: leerla
// aquí gastaría el tiempo de procesador del plan gratis.
import { json, readDoc } from '../_firebase.js';

const API = 'https://firestore.googleapis.com/v1/projects/bizly-store/databases/(default)/documents:runQuery';
const HOURS = 6; // por si un cambio se hizo a mano en la consola, sin mover catalogAt

async function list(collectionId, id) {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        where: { fieldFilter: { field: { fieldPath: 'businessId' }, op: 'EQUAL', value: { stringValue: id } } },
      },
    }),
  });
  if (!res.ok) throw new Error(`${collectionId}: ${res.status}`);
  return res.text();
}

export async function onRequestGet({ request, waitUntil }) {
  const { origin, searchParams } = new URL(request.url);
  const id = searchParams.get('tienda') || '';
  if (!/^[a-z0-9-]{3,40}$/.test(id)) return json({ error: 'Esa tienda no existe.' }, 400);
  try {
    const business = await readDoc(`businesses/${id}`);
    if (!business) return json({ error: 'Esa tienda no existe.' }, 404);

    const key = new Request(`${origin}/api/catalogo?tienda=${id}&v=${business.data.catalogAt || 0}`);
    const saved = await caches.default.match(key);
    const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
    if (saved) return new Response(saved.body, { headers: { ...headers, 'X-Catalogo': 'guardado' } });

    const [products, categories] = await Promise.all([list('products', id), list('categories', id)]);
    const body = `{"products":${products},"categories":${categories}}`;
    waitUntil(
      caches.default.put(key, new Response(body, { headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${HOURS * 3600}` } }))
    );
    return new Response(body, { headers });
  } catch (e) {
    // El navegador lee directo de Firestore.
    console.error('catalogo:', e.message);
    return json({ error: 'No disponible.' }, 502);
  }
}
