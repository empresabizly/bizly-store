// Arma la vista previa (foto, nombre y descripción) que muestran WhatsApp,
// Facebook, etc. cuando alguien comparte una tienda o un producto.

const DOCS = 'https://firestore.googleapis.com/v1/projects/bizly-store/databases/(default)/documents';

export const BOTS = /whatsapp|facebookexternalhit|facebot|twitterbot|telegrambot|linkedinbot|slackbot|discordbot|pinterest|googlebot|bingbot/i;

const escape = (t) =>
  String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function readDoc(path) {
  const res = await fetch(`${DOCS}/${path}`);
  if (!res.ok) return null;
  const { fields = {} } = await res.json();
  return (name) => {
    const v = fields[name];
    return v ? v.stringValue ?? v.doubleValue ?? (v.integerValue && Number(v.integerValue)) ?? v.booleanValue : undefined;
  };
}

function shareImage(url) {
  return url && url.includes('res.cloudinary.com')
    ? url.replace('/upload/', '/upload/f_jpg,q_auto,c_fill,w_1200,h_630/')
    : url;
}

/** Devuelve el HTML con las etiquetas de la tienda, o null si no existe. */
export async function withPreview(html, pathname, origin) {
  const [, slug, productId] = /^\/tienda\/([^/]+)(?:\/producto\/([^/]+))?/.exec(pathname) || [];
  if (!slug) return null;
  // El id ya viene codificado en la dirección; se vuelve a codificar por seguridad.
  const id = (s) => encodeURIComponent(decodeURIComponent(s));
  const [store, product] = await Promise.all([
    readDoc(`businesses/${id(slug)}`),
    productId ? readDoc(`products/${id(productId)}`) : null,
  ]);
  if (!store) return null;
  const own = product && product('businessId') === store('id') && product('available') ? product : null;

  const title = own ? `${own('name')} | ${store('name')}` : store('name');
  const price = own && `$${Number(own('price')).toLocaleString('es-MX')} MXN`;
  const text = own
    ? [price, own('description')].filter(Boolean).join('. ')
    : store('tagline') || store('description') || `Tienda en línea de ${store('name')}`;
  const description = text.replace(/\s+/g, ' ').slice(0, 180);
  const image = shareImage((own && own('imageUrl')) || store('coverUrl') || store('logoUrl')) || `${origin}/icon-512.png`;

  const tags = [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}" />`,
    `<meta property="og:type" content="${own ? 'product' : 'website'}" />`,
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
