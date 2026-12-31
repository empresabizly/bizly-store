/**
 * Enlaces de las tiendas.
 *   tudominio.com/aroma-luna     enlace corto, el que se comparte
 *   tudominio.com/tienda/…       enlace anterior, sigue funcionando
 *   www.aromaluna.com            dominio propio del negocio (plan Negocio)
 */
import { Business } from '../types';

// Direcciones donde vive la plataforma. En cualquier otra, la app busca qué
// tienda tiene conectado ese dominio. Si compras un dominio para Bizly Store,
// agrégalo aquí y en functions/_tienda.js.
const PLATFORM = /(^localhost$|^127\.0\.0\.1$|(^|\.)(pages\.dev|netlify\.app|bizlystudio\.com|bizlystore\.com|bizly\.store)$)/;

export function isPlatformHost(host = window.location.hostname): boolean {
  return PLATFORM.test(host);
}

// Palabras que la plataforma usa en sus direcciones: ninguna tienda puede
// llamarse así. La misma lista está en firestore.rules.
export const RESERVED = [
  'login', 'registro', 'onboarding', 'dashboard', 'tienda', 'producto', 'privacidad', 'terminos', 'devoluciones',
  'admin', 'api', 'assets', 'www', 'app', 'ayuda', 'soporte', 'planes', 'precios', 'blog', 'bizly', 'bizly-store',
  'ejemplos', 'demos', 'plantillas', 'inicio', 'guias', 'invitar', 'sitemap', 'crear-tienda-online-gratis',
  'tienda-online-para-emprendedores', 'catalogo-digital-whatsapp', 'crear-catalogo-de-productos', 'tienda-online-de-ropa',
  'tienda-online-de-comida',
];

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');
}

export function slugProblem(slug: string): string {
  if (slug.length < 3) return 'El enlace necesita al menos 3 letras o números.';
  if (RESERVED.includes(slug)) return 'Ese enlace lo usa la plataforma. Prueba con otro.';
  return '';
}

/** Ruta de la tienda dentro de la plataforma. */
export function storePath(slug: string): string {
  return `/${slug}`;
}

/** El enlace que se comparte: su dominio si ya está conectado; si no, el corto. */
export function storeUrl(business: Pick<Business, 'slug' | 'customDomain'>): string {
  return business.customDomain ? `https://${business.customDomain}` : `${window.location.origin}${storePath(business.slug)}`;
}

export function withoutProtocol(url: string): string {
  return url.replace(/^https?:\/\//, '');
}

/** "https://WWW.MiTienda.com/" → "www.mitienda.com"; vacío si no parece un dominio. */
export function cleanDomain(text: string): string {
  const d = text.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/?#].*$/, '').replace(/\.$/, '');
  if (!/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(d) || d.length > 100) return '';
  // Sin "www" u otro prefijo, el proveedor del dominio no deja apuntarlo aquí.
  const parts = d.split('.');
  const twoPartEnding = /^(com|org|net|gob|edu|co)\.[a-z]{2}$/.test(parts.slice(-2).join('.'));
  return parts.length === (twoPartEnding ? 3 : 2) ? `www.${d}` : d;
}
