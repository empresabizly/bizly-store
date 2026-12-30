// Función de Cloudflare Pages para /tienda/*. A las personas les da la página
// normal; a los robots que arman vistas previas, la misma página con la foto y
// el nombre de la tienda. Si algo falla, siempre se entrega la página normal.
import { BOTS, withPreview } from './_vista.js';

export async function onRequestGet({ request, env, next }) {
  if (!BOTS.test(request.headers.get('User-Agent') || '')) return next();
  const page = await env.ASSETS.fetch(new URL('/', request.url));
  try {
    const url = new URL(request.url);
    const html = await withPreview(await page.clone().text(), url.pathname, url.origin);
    if (html) return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
  } catch {
    // Se cae a la página normal.
  }
  return page;
}
