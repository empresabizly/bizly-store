// Arma la vista previa (foto, nombre y descripción) que muestran WhatsApp,
// Facebook, etc. cuando alguien comparte una tienda o un producto.

const DOCS = 'https://firestore.googleapis.com/v1/projects/bizly-store/databases/(default)/documents';

export const BOTS = /whatsapp|facebookexternalhit|facebot|twitterbot|telegrambot|linkedinbot|slackbot|discordbot|pinterest|googlebot|bingbot/i;

const escape = (t) =>
  String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Las mismas direcciones de src/config/site.ts.
export const PLATFORM = /(^localhost$|^127\.0\.0\.1$|(^|\.)(pages\.dev|netlify\.app|bizlystudio\.com|bizlystore\.com|bizly\.store)$)/;

function reader(fields = {}) {
  return (name) => {
    const v = fields[name];
    if (!v) return undefined;
    if ('integerValue' in v) return Number(v.integerValue);
    return v.stringValue ?? v.doubleValue ?? v.booleanValue;
  };
}

async function readDoc(path) {
  const res = await fetch(`${DOCS}/${path}`);
  return res.ok ? reader((await res.json()).fields) : null;
}

async function storeByDomain(host) {
  const res = await fetch(`${DOCS}:runQuery`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'businesses' }],
        where: { fieldFilter: { field: { fieldPath: 'customDomain' }, op: 'EQUAL', value: { stringValue: host } } },
        limit: 1,
      },
    }),
  });
  const found = res.ok ? (await res.json())[0]?.document : null;
  return found ? reader(found.fields) : null;
}

function shareImage(url) {
  return url && url.includes('res.cloudinary.com')
    ? url.replace('/upload/', '/upload/f_jpg,q_auto,c_fill,w_1200,h_630/')
    : url;
}

/** Devuelve el HTML con las etiquetas de la tienda, o null si no existe. */
export async function withPreview(html, address) {
  const { pathname, hostname, origin } = new URL(address);
  // El id ya viene codificado en la dirección; se vuelve a codificar por seguridad.
  const id = (s) => encodeURIComponent(decodeURIComponent(s));
  const own = !PLATFORM.test(hostname);
  const [, slug, rest] = own ? [null, null, pathname] : /^(?:\/tienda)?\/([^/]+)(\/.*)?$/.exec(pathname) || [];
  if (!own && !slug) return null;
  const productId = /^\/producto\/([^/]+)/.exec(rest || '')?.[1];
  const [store, product] = await Promise.all([
    own ? storeByDomain(hostname) : readDoc(`businesses/${id(slug)}`),
    productId ? readDoc(`products/${id(productId)}`) : null,
  ]);
  if (!store) return null;
  const item = product && product('businessId') === store('id') && product('available') ? product : null;

  const title = item ? `${item('name')} | ${store('name')}` : store('name');
  const price = item && `$${Number(item('price')).toLocaleString('es-MX')} MXN`;
  const text = item
    ? [price, item('description')].filter(Boolean).join('. ')
    : store('tagline') || store('description') || `Tienda en línea de ${store('name')}`;
  const description = text.replace(/\s+/g, ' ').slice(0, 180);
  const image = shareImage((item && item('imageUrl')) || store('coverUrl') || store('logoUrl')) || `${origin}/icon-512.png`;

  const tags = [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}" />`,
    `<meta property="og:type" content="${item ? 'product' : 'website'}" />`,
    `<meta property="og:site_name" content="${escape(store('name'))}" />`,
    `<meta property="og:title" content="${escape(title)}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    `<meta property="og:image" content="${escape(image)}" />`,
    `<meta property="og:url" content="${escape(origin + pathname)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join('\n    ');
  return html
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta name="description"[^>]*>/, '')
    .replace('</head>', () => `  ${tags}\n  </head>`);
}
