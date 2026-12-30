// Función de Cloudflare Pages para las direcciones de tiendas (ver
// public/_routes.json). A las personas les da la página normal; a los robots que
// arman vistas previas, la misma página con la foto y el nombre de la tienda.
// Si algo falla, siempre se entrega la página normal.
import { BOTS, withPreview } from './_tienda.js';

export async function onRequestGet({ request, env, next }) {
  if (!BOTS.test(request.headers.get('User-Agent') || '')) return next();
  const page = await env.ASSETS.fetch(new URL('/', request.url));
  try {
    const html = await withPreview(await page.clone().text(), request.url);
    if (html) return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
  } catch {
    // Se cae a la página normal.
  }
  return page;
}
