/**
 * BIZLY STUDIO: catálogo de piezas con las que se arma una tienda.
 *
 * Para agregar una composición nueva: se escribe su componente en
 * src/store/sections/, se registra su clave aquí y se dibuja su miniatura en
 * src/studio/wireframes.ts. El editor y la tienda la toman solos.
 */
import {
  CardKind, FooterLayout, HeadStyle, NavLayout, Recipe, SectionType, StudioConfig, StudioSection, StudioStyle, Tone,
} from '../types';
import { contrastRatio, isDark, mix, readableAccent, textOn } from './design';
import { FONT_LIST, fontFamily } from './fonts';

/** Nivel de plan que incluye Studio (3 = Negocio, ver plans.ts). */
export const STUDIO_LEVEL = 3;
export const MAX_SECTIONS = 16;
export const MAX_POINTS = 6;

type Labels<K extends string> = Record<K, { label: string }>;

export const SECTIONS: Record<SectionType, { label: string; hint: string; layouts: Record<string, string> }> = {
  portada: {
    label: 'Portada',
    hint: 'Lo primero que ve tu cliente',
    layouts: {
      editorial: 'Editorial', vitrina: 'Mostrador', cine: 'Cinematográfica', corporativa: 'Corporativa',
      producto: 'Producto estrella', lujo: 'Lujo', revista: 'Revista', collage: 'Collage', bloque: 'Impacto',
      sencillo: 'Solo letra', dividido: 'Dividida', portada: 'Foto completa', tarjeta: 'Panel de color',
    },
  },
  categorias: {
    label: 'Categorías',
    hint: 'Entradas a cada tipo de producto',
    layouts: {
      mosaico: 'Fotos con nombre', asimetrico: 'Asimétrica', circulos: 'Círculos',
      lista: 'Lista grande', indice: 'Índice', etiquetas: 'Etiquetas',
    },
  },
  productos: {
    label: 'Productos',
    hint: 'Todos, destacados, ofertas o una categoría',
    layouts: {
      cuadricula: 'Cuadrícula', editorial: 'Editorial', carrusel: 'Carrusel', destacado: 'Uno grande',
      alterno: 'Alternados', mosaico: 'Mosaico', por_categoria: 'Por categoría', menu: 'Menú de carta', lista: 'Lista detallada',
    },
  },
  historia: {
    label: 'Texto e historia',
    hint: 'Quién eres y qué te hace distinto',
    layouts: { centrado: 'Frase grande', imagen_izq: 'Foto a la izquierda', imagen_der: 'Foto a la derecha', columnas: 'Dos columnas' },
  },
  banner: {
    label: 'Banner',
    hint: 'Una promoción o un lanzamiento',
    layouts: { completo: 'Foto completa', dividido: 'Dividido', franja: 'Franja' },
  },
  puntos: {
    label: 'Servicios o puntos clave',
    hint: 'Hasta 6 textos cortos escritos por ti',
    layouts: { columnas: 'Columnas', filas: 'Filas', panel: 'Panel' },
  },
  galeria: {
    label: 'Galería',
    hint: 'Fotos de tu negocio',
    layouts: { mosaico: 'Mosaico', carrusel: 'Carrusel', pareja: 'De dos en dos' },
  },
  preguntas: {
    label: 'Preguntas frecuentes',
    hint: 'Resuelve dudas antes de que pregunten',
    layouts: { lista: 'Lista', dos_columnas: 'Título al lado' },
  },
  informacion: {
    label: 'Horario y contacto',
    hint: 'Dónde estás, cuándo abres y cómo escribirte',
    layouts: { columnas: 'Columnas', tarjeta: 'Panel grande', franja: 'Franja' },
  },
};

/** Nombre de una sección en el editor: su título o, en productos, qué muestra. */
export function sectionName(s: StudioSection): string {
  if (s.title) return s.title;
  if (s.type !== 'productos') return SECTIONS[s.type].label;
  const source = s.source || 'todos';
  const names: Record<string, string> = { todos: 'Todos los productos', destacados: 'Destacados', nuevos: 'Lo más nuevo', ofertas: 'Ofertas' };
  return source.startsWith('cat:') ? source.slice(4) : names[source] || 'Productos';
}

export const SECTION_TYPES = Object.keys(SECTIONS) as SectionType[];

export const NAVS: Labels<NavLayout> = {
  linea: { label: 'En línea' },
  centrado: { label: 'Nombre al centro' },
  minimo: { label: 'Mínimo' },
  barra: { label: 'Con botón' },
  categorias: { label: 'Con categorías' },
};
export const FOOTERS: Labels<FooterLayout> = {
  columnas: { label: 'Columnas' },
  grande: { label: 'Nombre gigante' },
  centrado: { label: 'Centrado' },
};
export const CARDS: Labels<CardKind> = {
  limpia: { label: 'Limpia' },
  boutique: { label: 'Boutique' },
  platillo: { label: 'Platillo' },
  ficha: { label: 'Ficha técnica' },
  sobrepuesta: { label: 'Texto sobre foto' },
  marco: { label: 'Con marco' },
};
export const HEADS: Labels<HeadStyle> = {
  izquierda: { label: 'Izquierda' },
  centrado: { label: 'Centrado' },
  linea: { label: 'Con línea' },
  gigante: { label: 'Gigante' },
};
export const TONES: Labels<Tone> = {
  base: { label: 'Normal' },
  suave: { label: 'Suave' },
  oscuro: { label: 'Oscuro' },
  marca: { label: 'Tu color' },
};

/** Opciones de estilo que se eligen con botones. */
export const STYLE_CHOICES = {
  titleSize: { s: { label: 'Discreto' }, m: { label: 'Medio' }, l: { label: 'Grande' }, xl: { label: 'Enorme' } },
  spacing: { compacto: { label: 'Compacto' }, normal: { label: 'Normal' }, amplio: { label: 'Amplio' } },
  corners: { recto: { label: 'Rectas' }, suave: { label: 'Suaves' }, redondo: { label: 'Redondas' } },
  borders: { ninguno: { label: 'Sin borde' }, fino: { label: 'Fino' }, marcado: { label: 'Marcado' } },
  shadow: { ninguna: { label: 'Sin sombra' }, suave: { label: 'Suave' }, fuerte: { label: 'Fuerte' } },
  buttons: { recto: { label: 'Rectos' }, suave: { label: 'Suaves' }, redondo: { label: 'Redondos' } },
  buttonFill: { solido: { label: 'Relleno' }, contorno: { label: 'Contorno' }, subrayado: { label: 'Solo texto' } },
  photo: { cuadrada: { label: 'Cuadrada' }, vertical: { label: 'Vertical' }, alta: { label: 'Muy alta' }, horizontal: { label: 'Horizontal' } },
  motion: { ninguno: { label: 'Ninguno' }, suave: { label: 'Suave' }, marcado: { label: 'Marcado' } },
  photoEffect: { natural: { label: 'Natural' }, calida: { label: 'Cálida' }, contraste: { label: 'Contraste' }, grises: { label: 'Blanco y negro' } },
} as const;

export const WEIGHTS: Record<number, { label: string }> = {
  400: { label: 'Ligera' }, 500: { label: 'Media' }, 600: { label: 'Seminegra' }, 700: { label: 'Negra' }, 800: { label: 'Extra negra' },
};

/** Paletas completas: marca, fondo y secciones oscuras. */
export const PALETTES: { name: string; accent: string; background: string; dark: string }[] = [
  { name: 'Tinta', accent: '#16171B', background: '#FFFFFF', dark: '#16171B' },
  { name: 'Cobalto', accent: '#1F3FD6', background: '#F4F6FB', dark: '#101B4D' },
  { name: 'Granate', accent: '#7A1730', background: '#FBF7F6', dark: '#3A0B18' },
  { name: 'Bosque', accent: '#1F5B45', background: '#F2F6F1', dark: '#10281F' },
  { name: 'Mandarina', accent: '#E8590C', background: '#FFFFFF', dark: '#2B1408' },
  { name: 'Cacao', accent: '#D69A5B', background: '#241813', dark: '#17100C' },
  { name: 'Lavanda', accent: '#5B3FB5', background: '#F3F0FB', dark: '#241A4A' },
  { name: 'Fresa', accent: '#D1345B', background: '#FFF1F3', dark: '#471020' },
];

// ---------- Del estilo guardado a variables CSS ----------

const TITLE_SCALE = { s: 0.72, m: 0.88, l: 1, xl: 1.2 };
const SPACE = { compacto: 'clamp(1.6rem, 3vw, 2.6rem)', normal: 'clamp(2.25rem, 4.6vw, 4.25rem)', amplio: 'clamp(3rem, 6.6vw, 6.25rem)' };
const CORNER = { recto: ['0px', '0px'], suave: ['10px', '6px'], redondo: ['24px', '12px'] };
const BUTTON = { recto: '0px', suave: '10px', redondo: '999px' };
const SHADOW = { ninguna: 'none', suave: '0 8px 24px -14px rgba(0,0,0,.28)', fuerte: '0 22px 44px -18px rgba(0,0,0,.45)' };
export const PHOTO_CLASS = { cuadrada: 'aspect-square', vertical: 'aspect-[4/5]', alta: 'aspect-[2/3]', horizontal: 'aspect-[4/3]' };

/**
 * Colores de una sección según su tono. Todo sale del fondo, el color de marca y
 * el color oscuro de ESTA tienda, y siempre se corrige para que se pueda leer.
 */
export function toneVars(style: StudioStyle, brand: string, tone: Tone = 'base'): Record<string, string> {
  const auto = (bg: string) => (isDark(bg) ? '#F7F5F1' : '#16171B');
  const base = style.background;
  const bg =
    tone === 'marca' ? brand : tone === 'oscuro' ? style.dark || '#16171B' : tone === 'suave' ? mix(base, auto(base), 0.055) : base;
  const ink =
    tone === 'marca' ? textOn(brand) : style.ink && tone !== 'oscuro' ? readableAccent(style.ink, bg) : auto(bg);
  // Un botón del mismo color que el fondo no se vería: se invierte.
  const accent = tone === 'marca' || contrastRatio(brand, bg) < 1.7 ? ink : brand;
  const accentOn = accent === ink ? bg : textOn(accent);
  return {
    '--store-bg': bg,
    '--ink': ink,
    '--muted': mix(ink, bg, 0.3),
    '--line': mix(ink, bg, 0.82),
    '--surface': mix(ink, bg, 0.93),
    '--accent': accent,
    '--accent-on': accentOn,
    '--accent-text': readableAccent(accent, bg),
    colorScheme: isDark(bg) ? 'dark' : 'light',
  };
}

export function styleVars(style: StudioStyle, brand: string): Record<string, string> {
  return {
    ...toneVars(style, brand),
    '--store-heading': fontFamily(style.headingFont),
    '--store-body': fontFamily(style.bodyFont),
    '--title-weight': String(style.headingWeight),
    '--title-scale': String(TITLE_SCALE[style.titleSize]),
    '--space': SPACE[style.spacing],
    '--corner': CORNER[style.corners][0],
    '--radius-sm': CORNER[style.corners][1],
    '--radius': BUTTON[style.buttons],
    '--card-line': style.borders === 'ninguno' ? '0px' : style.borders === 'fino' ? '1px' : '2px',
    '--card-shadow': SHADOW[style.shadow],
  };
}

// ---------- Lectura segura de lo guardado ----------

const newId = () => Math.random().toString(36).slice(2, 9);

export function newSection(type: SectionType, layout?: string): StudioSection {
  const s: StudioSection = { id: newId(), type, layout: layout || Object.keys(SECTIONS[type].layouts)[0] };
  if (type === 'productos') s.source = 'todos';
  if (type === 'puntos') s.items = [{ t: '', d: '' }];
  return s;
}

/** Repara una receta incompleta o de una versión anterior: la tienda nunca debe fallar por su diseño. */
export function normalize<T extends Recipe>(raw: Partial<T> | null | undefined, fallback: Recipe): T {
  const r = (raw || {}) as Partial<StudioConfig>;
  const pick = <K extends string>(options: Record<K, unknown>, value: unknown, other: K): K =>
    typeof value === 'string' && value in options ? (value as K) : other;
  const style = { ...fallback.style, ...(r.style || {}) } as StudioStyle;
  (Object.keys(STYLE_CHOICES) as (keyof typeof STYLE_CHOICES)[]).forEach((k) => {
    (style as any)[k] = pick(STYLE_CHOICES[k] as Record<string, unknown>, style[k], fallback.style[k] as string);
  });
  const hex = (v: unknown) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
  if (!hex(style.background)) style.background = fallback.style.background;
  if (!hex(style.ink)) delete style.ink;
  if (!hex(style.dark)) delete style.dark;
  if (!FONT_LIST[style.headingFont]) style.headingFont = fallback.style.headingFont;
  if (!FONT_LIST[style.bodyFont]) style.bodyFont = fallback.style.bodyFont;
  const sections = (Array.isArray(r.sections) ? r.sections : fallback.sections)
    .filter((s) => s && SECTIONS[s.type])
    .slice(0, MAX_SECTIONS)
    .map((s) => ({ ...s, id: s.id || newId(), layout: pick(SECTIONS[s.type].layouts, s.layout, Object.keys(SECTIONS[s.type].layouts)[0]) }));
  return {
    ...r,
    nav: { layout: pick(NAVS, r.nav?.layout, fallback.nav.layout), tone: pick(TONES, r.nav?.tone, fallback.nav.tone) },
    footer: { layout: pick(FOOTERS, r.footer?.layout, fallback.footer.layout), tone: pick(TONES, r.footer?.tone, fallback.footer.tone) },
    card: pick(CARDS, r.card, fallback.card),
    head: pick(HEADS, r.head, fallback.head),
    style,
    sections,
  } as unknown as T;
}
