import { Business } from '../types';

/**
 * Cloudinary redimensiona al vuelo: insertamos una transformación en la URL
 * del logo para obtener un ícono cuadrado de cualquier tamaño, sin tener
 * que guardar varias versiones.
 */
function squareIcon(logoUrl: string, size: number): string {
  if (logoUrl.includes('/upload/')) {
    return logoUrl.replace('/upload/', `/upload/w_${size},h_${size},c_pad,b_white,f_png/`);
  }
  return logoUrl;
}

/**
 * Hace que la tienda actual sea instalable con SU propia identidad
 * (nombre, logo y color del negocio) en vez del genérico de Bizly Store.
 * Devuelve una función para restaurar todo al salir de la tienda.
 */
export function applyStorePwa(business: Business): () => void {
  const origin = window.location.origin;
  const startUrl = `/tienda/${business.slug}`;
  const accent = business.primaryColor || '#0B0F19';

  const icon192 = business.logoUrl ? squareIcon(business.logoUrl, 192) : `${origin}/icon-192.png`;
  const icon512 = business.logoUrl ? squareIcon(business.logoUrl, 512) : `${origin}/icon-512.png`;

  const manifest = {
    id: startUrl,
    name: business.name,
    short_name: business.name.length > 12 ? business.name.slice(0, 12) : business.name,
    description: business.tagline || business.description || `Tienda en línea de ${business.name}`,
    start_url: `${origin}${startUrl}`,
    scope: `${origin}${startUrl}`,
    display: 'standalone',
    lang: 'es',
    background_color: '#ffffff',
    theme_color: accent,
    icons: [
      { src: icon192, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: icon512, sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };

  const blobUrl = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' }));

  const manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  const previousManifestHref = manifestLink?.getAttribute('href') || null;
  manifestLink?.setAttribute('href', blobUrl);

  const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const previousTheme = themeMeta?.getAttribute('content') || null;
  themeMeta?.setAttribute('content', accent);

  // iOS ignora el manifest: usa estas etiquetas para el ícono y el nombre.
  const appleIcon = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
  const previousAppleIcon = appleIcon?.getAttribute('href') || null;
  appleIcon?.setAttribute('href', business.logoUrl ? squareIcon(business.logoUrl, 180) : `${origin}/apple-touch-icon.png`);

  const appleTitle = document.createElement('meta');
  appleTitle.name = 'apple-mobile-web-app-title';
  appleTitle.content = business.name;
  document.head.appendChild(appleTitle);

  const previousTitle = document.title;
  document.title = `${business.name} — Tienda en línea`;

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  return () => {
    if (previousManifestHref) manifestLink?.setAttribute('href', previousManifestHref);
    if (previousTheme) themeMeta?.setAttribute('content', previousTheme);
    if (previousAppleIcon) appleIcon?.setAttribute('href', previousAppleIcon);
    appleTitle.remove();
    document.title = previousTitle;
    URL.revokeObjectURL(blobUrl);
  };
}
