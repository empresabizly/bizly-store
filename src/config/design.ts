/**
 * Estudio de diseño: todo lo que un negocio puede personalizar en su tienda.
 *
 * Cada opción pide un "nivel" (designLevel en plans.ts):
 *   0 Gratis · 1 Básico · 2 Emprendedor · 3 Negocio
 *
 * La tienda pública SIEMPRE pasa por allowedDesign(), que quita lo que el plan
 * vigente no incluye. Así, si un plan vence, la tienda sigue funcionando con
 * el diseño gratis y lo guardado regresa solo cuando el cliente renueva.
 */
import { Business, StoreDesign } from '../types';
import { ThemeKey } from './storeTemplates';

export type FontKey = NonNullable<StoreDesign['font']>;
export type BackgroundKey = NonNullable<StoreDesign['background']>;
export type HeaderKey = NonNullable<StoreDesign['header']>;
export type ButtonKey = NonNullable<StoreDesign['buttons']>;
export type PhotoKey = NonNullable<StoreDesign['photo']>;

export const MAX_GALLERY = 6;
export const MAX_FAQ = 6;

/** Parejas de letras listas (las familias viven en fonts.ts). */
export const FONTS: Record<FontKey, { label: string; heading: string; body: string; weight: number }> = {
  clasica: { label: 'Clásica', heading: 'poppins', body: 'inter', weight: 700 },
  editorial: { label: 'Editorial', heading: 'playfair', body: 'lato', weight: 700 },
  lujo: { label: 'Lujo', heading: 'cormorant', body: 'montserrat', weight: 600 },
  impacto: { label: 'Impacto', heading: 'archivo-black', body: 'archivo', weight: 400 },
  dulce: { label: 'Dulce', heading: 'fredoka', body: 'nunito', weight: 600 },
  artesanal: { label: 'Artesanal', heading: 'bitter', body: 'karla', weight: 700 },
};

export const BACKGROUNDS: Record<Exclude<BackgroundKey, 'propio'>, { label: string; color: string }> = {
  crema: { label: 'Crema', color: '#FAF9F6' },
  blanco: { label: 'Blanco', color: '#FFFFFF' },
  arena: { label: 'Arena', color: '#F1E9DB' },
  rosa: { label: 'Rosa', color: '#FBECEF' },
  menta: { label: 'Menta', color: '#E8F3EC' },
  cielo: { label: 'Cielo', color: '#E8F0F9' },
  cacao: { label: 'Cacao', color: '#211713' },
  noche: { label: 'Noche', color: '#101114' },
};

export const HEADERS: Record<HeaderKey, { label: string; hint: string }> = {
  tarjeta: { label: 'Clásico', hint: 'Panel con tu color y una foto' },
  portada: { label: 'Portada completa', hint: 'Tu foto a pantalla completa con texto encima' },
  dividido: { label: 'Dividido', hint: 'Texto de un lado y foto del otro' },
  sencillo: { label: 'Sencillo', hint: 'Letra gigante, sin foto' },
};

export const BUTTONS: Record<ButtonKey, { label: string; className: string }> = {
  redondo: { label: 'Redondos', className: 'rounded-full' },
  suave: { label: 'Suaves', className: 'rounded-xl' },
  recto: { label: 'Rectos', className: 'rounded-none' },
};

export const PHOTOS: Record<PhotoKey, { label: string; className: string }> = {
  cuadrada: { label: 'Cuadrada', className: 'aspect-square' },
  vertical: { label: 'Vertical', className: 'aspect-[3/4]' },
  horizontal: { label: 'Horizontal', className: 'aspect-[4/3]' },
};

export interface Look {
  key: string;
  label: string;
  idealFor: string;
  color: string;
  theme: ThemeKey;
  design: Pick<StoreDesign, 'font' | 'background' | 'header' | 'buttons' | 'photo'>;
}

export const LOOKS: Look[] = [
  { key: 'boutique', label: 'Boutique', idealFor: 'Ropa y accesorios', color: '#1A1A1A', theme: 'elegante', design: { font: 'editorial', background: 'blanco', header: 'dividido', buttons: 'recto', photo: 'vertical' } },
  { key: 'perfume', label: 'Perfume', idealFor: 'Perfumes y joyería', color: '#C6A15B', theme: 'elegante', design: { font: 'lujo', background: 'noche', header: 'portada', buttons: 'recto', photo: 'vertical' } },
  { key: 'reposteria', label: 'Repostería', idealFor: 'Postres y pasteles', color: '#C8476B', theme: 'audaz', design: { font: 'dulce', background: 'rosa', header: 'portada', buttons: 'redondo', photo: 'cuadrada' } },
  { key: 'antojo', label: 'Antojo', idealFor: 'Comida y bebidas', color: '#D9381E', theme: 'audaz', design: { font: 'impacto', background: 'crema', header: 'portada', buttons: 'redondo', photo: 'cuadrada' } },
  { key: 'cafeteria', label: 'Cafetería', idealFor: 'Café, pan y chocolate', color: '#D08C4A', theme: 'minimalista', design: { font: 'artesanal', background: 'cacao', header: 'dividido', buttons: 'suave', photo: 'horizontal' } },
  { key: 'taller', label: 'Taller', idealFor: 'Artesanías y regalos', color: '#A14B2A', theme: 'minimalista', design: { font: 'artesanal', background: 'arena', header: 'dividido', buttons: 'suave', photo: 'cuadrada' } },
  { key: 'natural', label: 'Natural', idealFor: 'Belleza y bienestar', color: '#2F6B4F', theme: 'minimalista', design: { font: 'editorial', background: 'menta', header: 'tarjeta', buttons: 'redondo', photo: 'vertical' } },
  { key: 'urbano', label: 'Urbano', idealFor: 'Tenis, gorras y tecnología', color: '#3D6BFF', theme: 'audaz', design: { font: 'impacto', background: 'noche', header: 'sencillo', buttons: 'suave', photo: 'cuadrada' } },
];

export type DesignLevel = 0 | 1 | 2 | 3;

export const LEVEL_PLAN: Record<DesignLevel, Business['plan']> = {
  0: 'gratis',
  1: 'basico',
  2: 'emprendedor',
  3: 'negocio',
};

export function bannerHasContent(design: StoreDesign): boolean {
  return !!(design.banner && (design.banner.title || design.banner.text || design.banner.imageUrl));
}

/** Nivel mínimo que hace falta para publicar este diseño tal cual. */
export function requiredLevel(design: StoreDesign, theme?: string): DesignLevel {
  if (design.gallery?.length || design.faq?.length || design.background === 'propio') return 3;
  if (
    (design.font && design.font !== 'clasica') ||
    (design.background && design.background !== 'crema') ||
    (design.header && design.header !== 'tarjeta') ||
    (theme && theme !== 'minimalista') ||
    bannerHasContent(design)
  )
    return 2;
  if (design.announcement || design.buttons || design.photo) return 1;
  return 0;
}

/** Deja solo lo que el nivel permite. Es lo que se muestra al público. */
export function allowedDesign(design: StoreDesign | undefined, level: DesignLevel): StoreDesign {
  const d = design || {};
  const out: StoreDesign = {};
  if (level >= 1) {
    out.announcement = d.announcement;
    out.buttons = d.buttons;
    out.photo = d.photo;
  }
  if (level >= 2) {
    out.font = d.font;
    out.background = d.background === 'propio' && level < 3 ? undefined : d.background;
    out.header = d.header;
    out.banner = d.banner;
  }
  if (level >= 3) {
    out.customBackground = d.customBackground;
    out.gallery = d.gallery;
    out.faq = d.faq;
  }
  // Las opciones clásicas son gratis aunque las demás de su grupo no lo sean.
  if (level < 2) {
    if (d.font === 'clasica') out.font = d.font;
    if (d.background === 'crema') out.background = d.background;
    if (d.header === 'tarjeta') out.header = d.header;
  }
  return out;
}

// ---------- Color: que el texto siempre se pueda leer ----------

function toRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  const n = parseInt(m ? m[1] : '2E8B00', 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance([r, g, b]: number[]): number {
  const f = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrast(a: number[], b: number[]): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

export function isDark(hex: string): boolean {
  return luminance(toRgb(hex)) < 0.18;
}

/** Texto sobre un botón del color de marca: blanco, o casi negro si no se leería. */
export function textOn(hex: string): string {
  return contrast(toRgb(hex), [255, 255, 255]) >= 3 ? '#FFFFFF' : '#16171B';
}

/** El color de marca, aclarado u oscurecido lo justo para leerse como texto. */
export function readableAccent(accent: string, background: string): string {
  const bg = toRgb(background);
  const target = isDark(background) ? 255 : 0;
  let c = toRgb(accent) as number[];
  for (let i = 0; i < 20 && contrast(c, bg) < 4.5; i++) {
    c = c.map((v) => Math.round(v + (target - v) * 0.1));
  }
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}

/** Mezcla dos colores; amount = cuánto entra del segundo (0 a 1). */
export function mix(a: string, b: string, amount: number): string {
  const [x, y] = [toRgb(a), toRgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * amount).toString(16).padStart(2, '0')).join('');
}

export function contrastRatio(a: string, b: string): number {
  return contrast(toRgb(a), toRgb(b));
}

/** Color del fondo elegido; undefined = el de la plantilla. */
export function backgroundColor(design: StoreDesign): string | undefined {
  if (!design.background) return undefined;
  if (design.background === 'propio') {
    return /^#[0-9a-f]{6}$/i.test(design.customBackground || '') ? design.customBackground! : BACKGROUNDS.crema.color;
  }
  return (BACKGROUNDS[design.background] || BACKGROUNDS.crema).color;
}
