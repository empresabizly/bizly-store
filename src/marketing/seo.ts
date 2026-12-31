/** Etiquetas para buscadores y vistas previas. Los datos estructurados repiten solo lo que la página dice. */
import { PLAN_FEATURES, PLAN_ORDER } from '../config/plans';
import { FAQ, GuidePage } from './pages';

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const json = (data: object) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
const questions = (list: { q: string; a: string }[]) => ({
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: list.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

function tags(site: string, path: string, title: string, description: string, extra: string[] = []) {
  const url = `${site}/${path}`;
  const image = `${site}/compartir.jpg`;
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="es_MX" />`,
    `<meta property="og:site_name" content="Bizly Store" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    ...extra,
  ].join('\n    ');
}

export function homeHead(site: string) {
  return tags(site, '', 'Bizly Store: tu tienda online con pedidos por WhatsApp', 'Crea tu tienda online, publica tus productos y recibe pedidos directamente por WhatsApp. Empieza gratis, sin tarjeta.', [
    '<link rel="preload" as="image" href="/demos/larga-comida.webp" fetchpriority="high" />',
    json({
      '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'Bizly Store', url: `${site}/`, applicationCategory: 'BusinessApplication', operatingSystem: 'Web', inLanguage: 'es-MX',
      publisher: { '@type': 'Organization', name: 'Bizly Studio', url: 'https://bizlystudio.com/' },
      offers: PLAN_ORDER.map((k) => ({ '@type': 'Offer', name: PLAN_FEATURES[k].label, price: PLAN_FEATURES[k].monthlyPrice, priceCurrency: 'MXN' })),
    }),
    json(questions(FAQ)),
  ]);
}

export function headFor(site: string, p: Pick<GuidePage, 'slug' | 'title' | 'description'> & Partial<GuidePage>) {
  return tags(site, p.slug, p.title, p.description, [
    ...(p.faq ? [json(questions(p.faq))] : []),
    ...(p.link
      ? [json({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Bizly Store', item: `${site}/` },
          { '@type': 'ListItem', position: 2, name: p.link, item: `${site}/${p.slug}` },
        ] })]
      : []),
  ]);
}
