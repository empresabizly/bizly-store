/** Solo se usa al compilar (scripts/prerender.mjs). */
import { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.js';
import { headFor, homeHead } from './marketing/seo';
import { PAGES } from './marketing/pages';
import { APP_FAQ, APP_PAGE } from './marketing/app';
import AppPage from './pages/AppPage';
import Guide from './pages/Guide';
import Landing from './pages/Landing';
import { Privacy, Refunds, Terms } from './pages/Legal';

export const SITE = 'https://store.bizlystudio.com';
const at = (path: string, page: ReactElement) => renderToStaticMarkup(<StaticRouter location={path}>{page}</StaticRouter>);

export function renderAll(): { file: string; html: string; head: string }[] {
  return [
    { file: 'inicio.html', html: at('/', <Landing />), head: homeHead(SITE) },
    { file: 'app.html', html: at('/app', <AppPage />), head: headFor(SITE, { ...APP_PAGE, faq: APP_FAQ }) },
    ...PAGES.map((p) => ({ file: `${p.slug}.html`, html: at(`/${p.slug}`, <Guide page={p} />), head: headFor(SITE, p) })),
    ...([['privacidad', 'Privacidad', <Privacy />], ['terminos', 'Términos', <Terms />], ['devoluciones', 'Devoluciones', <Refunds />]] as [string, string, ReactElement][]).map(
      ([slug, title, page]) => ({ file: `${slug}.html`, html: at(`/${slug}`, page), head: headFor(SITE, { slug, title: `${title} | Bizly Store`, description: `${title} de Bizly Store.` }) })
    ),
  ];
}

export function sitemap(): string {
  const day = new Date().toISOString().slice(0, 10);
  const urls = ['', 'app', ...PAGES.map((p) => p.slug), 'privacidad', 'terminos', 'devoluciones'];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${SITE}/${u}</loc><lastmod>${day}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`;
}
