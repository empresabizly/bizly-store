/**
 * Recetas de tienda.
 *
 * ENGINE_RECIPES: los 4 motores. Cada uno es una composición propia (menú,
 * portada, tarjeta, orden y forma de sus secciones), no un cambio de colores.
 * PRESETS: los 8 diseños de BIZLY STUDIO.
 * resolveRecipe(): decide qué receta ve el público según el plan.
 */
import { Business, Recipe, StoreDesign, StudioConfig, StudioSection, StudioStyle } from '../types';
import { FONTS, backgroundColor, bannerHasContent } from './design';
import { DEFAULT_SECTION_ORDER, EngineKey, getSectionOrder, getStoreEngine } from './storeTemplates';
import { STUDIO_LEVEL, normalize } from './studio';

const style = (s: Partial<StudioStyle> & Pick<StudioStyle, 'headingFont' | 'bodyFont'>): StudioStyle => ({
  background: '#FFFFFF', headingWeight: 600, titleSize: 'l', spacing: 'normal', corners: 'recto', borders: 'ninguno',
  shadow: 'ninguna', buttons: 'recto', buttonFill: 'solido', photo: 'cuadrada', photoEffect: 'natural', motion: 'ninguno', ...s,
});

type S = Omit<StudioSection, 'id'>;
const recipe = (r: Omit<Recipe, 'sections'> & { sections: S[] }): Recipe => ({
  ...r,
  sections: r.sections.map((s, i) => ({ ...s, id: `${s.type}-${i}` })),
});

const NEW: S = { type: 'productos', layout: 'cuadricula', source: 'nuevos', limit: 4, auto: true, slot: 'nuevos_lanzamientos' };
const SALE: S = { type: 'productos', layout: 'cuadricula', source: 'ofertas', limit: 4, auto: true, slot: 'promociones' };
const STAR: S = { type: 'productos', layout: 'cuadricula', source: 'destacados', limit: 6, auto: true, slot: 'destacados' };
const ALL: S = { type: 'productos', layout: 'cuadricula', source: 'todos', limit: 12, slot: 'catalogo' };

export const ENGINE_RECIPES: Record<EngineKey, Recipe> = {
  // Boutique: aire, fotos altas y productos contados como colección.
  fashion: recipe({
    nav: { layout: 'centrado', tone: 'base' },
    footer: { layout: 'grande', tone: 'base' },
    card: 'boutique',
    head: 'izquierda',
    style: style({ headingFont: 'bodoni', bodyFont: 'jost', headingWeight: 500, spacing: 'amplio', photo: 'alta' }),
    sections: [
      { type: 'portada', layout: 'editorial' },
      { ...NEW, layout: 'editorial', limit: 5 },
      { type: 'categorias', layout: 'asimetrico' },
      { ...STAR, layout: 'carrusel', limit: 8, title: 'Selección de la casa' },
      { ...SALE, columns: 3, limit: 3 },
      { ...ALL, columns: 3 },
      { type: 'historia', layout: 'centrado', tone: 'suave' },
      { type: 'informacion', layout: 'franja' },
    ],
  }),
  // Mostrador: se ve, se antoja, trae precio y se agrega con un toque.
  food: recipe({
    nav: { layout: 'categorias', tone: 'base' },
    footer: { layout: 'columnas', tone: 'marca' },
    card: 'platillo',
    head: 'izquierda',
    style: style({ background: '#FFFCF7', headingFont: 'bricolage', bodyFont: 'figtree', headingWeight: 800, spacing: 'compacto', corners: 'redondo', buttons: 'redondo', photo: 'horizontal' }),
    sections: [
      { type: 'portada', layout: 'vitrina' },
      { type: 'categorias', layout: 'circulos' },
      { ...SALE, layout: 'carrusel', tone: 'marca', limit: 6 },
      { ...STAR, layout: 'destacado', limit: 5 },
      { ...NEW, layout: 'carrusel', limit: 6 },
      { ...ALL, layout: 'por_categoria', limit: 60 },
      { type: 'informacion', layout: 'columnas', tone: 'suave' },
      { type: 'historia', layout: 'imagen_der' },
    ],
  }),
  // Restaurante: portada de cine, especialidades contadas una por una y carta.
  restaurant: recipe({
    nav: { layout: 'linea', tone: 'oscuro' },
    footer: { layout: 'centrado', tone: 'oscuro' },
    card: 'sobrepuesta',
    head: 'centrado',
    style: style({ dark: '#1A1512', headingFont: 'marcellus', bodyFont: 'mulish', headingWeight: 400, spacing: 'amplio', buttons: 'suave', corners: 'recto', photo: 'horizontal' }),
    sections: [
      { type: 'portada', layout: 'cine', tone: 'oscuro' },
      { type: 'historia', layout: 'centrado' },
      { ...STAR, layout: 'alterno', limit: 3, title: 'Especialidades' },
      { ...NEW, layout: 'carrusel', limit: 6 },
      { ...SALE, layout: 'carrusel', limit: 6 },
      { ...ALL, layout: 'menu', limit: 120, tone: 'suave' },
      { type: 'informacion', layout: 'tarjeta', tone: 'oscuro' },
    ],
  }),
  // Empresa: titular claro, índice de líneas de producto, fichas y contacto.
  business: recipe({
    nav: { layout: 'barra', tone: 'base' },
    footer: { layout: 'columnas', tone: 'oscuro' },
    card: 'ficha',
    head: 'linea',
    style: style({ dark: '#111C2B', headingFont: 'schibsted', bodyFont: 'franklin', headingWeight: 700, titleSize: 'm', corners: 'suave', borders: 'fino', buttons: 'suave', photo: 'horizontal' }),
    sections: [
      { type: 'portada', layout: 'corporativa' },
      { type: 'categorias', layout: 'indice' },
      { ...STAR, layout: 'destacado', limit: 4 },
      { ...NEW, columns: 4 },
      { ...SALE, columns: 4 },
      { ...ALL, columns: 3 },
      { type: 'historia', layout: 'columnas', tone: 'suave' },
      { type: 'informacion', layout: 'tarjeta', tone: 'oscuro' },
    ],
  }),
};

export interface Preset {
  key: string;
  label: string;
  hint: string;
  recipe: Recipe;
}

/** Los 8 diseños de Studio: cambian estructura, no solo acabado. */
export const PRESETS: Preset[] = [
  {
    key: 'editorial', label: 'Editorial', hint: 'Composición de revista de moda, con aire y fotos altas',
    recipe: recipe({
      nav: { layout: 'centrado', tone: 'base' }, footer: { layout: 'grande', tone: 'base' }, card: 'boutique', head: 'izquierda',
      style: style({ headingFont: 'bodoni', bodyFont: 'jost', headingWeight: 500, spacing: 'amplio', photo: 'alta' }),
      sections: [
        { type: 'portada', layout: 'editorial' },
        { type: 'historia', layout: 'centrado' },
        { type: 'productos', layout: 'editorial', source: 'nuevos', limit: 5, auto: true },
        { type: 'categorias', layout: 'asimetrico' },
        { type: 'productos', layout: 'cuadricula', source: 'todos', limit: 9, columns: 3 },
        { type: 'galeria', layout: 'pareja' },
      ],
    }),
  },
  {
    key: 'luxury', label: 'Luxury', hint: 'Oscuro, centrado y pausado, una pieza a la vez',
    recipe: recipe({
      nav: { layout: 'minimo', tone: 'base' }, footer: { layout: 'centrado', tone: 'base' }, card: 'boutique', head: 'centrado',
      style: style({ background: '#10201C', dark: '#0A1512', headingFont: 'cormorant', bodyFont: 'montserrat', headingWeight: 500, spacing: 'amplio', buttonFill: 'contorno', photo: 'vertical' }),
      sections: [
        { type: 'portada', layout: 'lujo' },
        { type: 'productos', layout: 'alterno', source: 'destacados', limit: 3, auto: true },
        { type: 'categorias', layout: 'lista', tone: 'oscuro' },
        { type: 'productos', layout: 'carrusel', source: 'todos', limit: 10 },
        { type: 'historia', layout: 'centrado', tone: 'oscuro' },
        { type: 'informacion', layout: 'franja' },
      ],
    }),
  },
  {
    key: 'modern', label: 'Modern', hint: 'Tu producto estrella al frente, listo para comprar',
    recipe: recipe({
      nav: { layout: 'barra', tone: 'base' }, footer: { layout: 'columnas', tone: 'base' }, card: 'limpia', head: 'izquierda',
      style: style({ background: '#F2F4F7', headingFont: 'sora', bodyFont: 'figtree', headingWeight: 600, titleSize: 'm', corners: 'suave', buttons: 'suave' }),
      sections: [
        { type: 'portada', layout: 'producto' },
        { type: 'categorias', layout: 'etiquetas' },
        { type: 'productos', layout: 'cuadricula', source: 'todos', limit: 8, columns: 4 },
        { type: 'puntos', layout: 'columnas', tone: 'oscuro' },
        { type: 'productos', layout: 'destacado', source: 'destacados', limit: 5, auto: true },
        { type: 'preguntas', layout: 'dos_columnas' },
      ],
    }),
  },
  {
    key: 'minimal', label: 'Minimal', hint: 'Solo letra, producto y espacio',
    recipe: recipe({
      nav: { layout: 'linea', tone: 'base' }, footer: { layout: 'centrado', tone: 'base' }, card: 'boutique', head: 'izquierda',
      style: style({ headingFont: 'instrument', bodyFont: 'instrument', headingWeight: 500, titleSize: 'm', spacing: 'amplio', buttonFill: 'subrayado', photo: 'cuadrada' }),
      sections: [
        { type: 'portada', layout: 'sencillo' },
        { type: 'productos', layout: 'cuadricula', source: 'todos', limit: 12, columns: 2 },
        { type: 'historia', layout: 'columnas' },
        { type: 'informacion', layout: 'franja' },
      ],
    }),
  },
  {
    key: 'bold', label: 'Bold', hint: 'Letra enorme, tu color a tope y marcos gruesos',
    recipe: recipe({
      nav: { layout: 'barra', tone: 'marca' }, footer: { layout: 'grande', tone: 'oscuro' }, card: 'marco', head: 'gigante',
      style: style({ headingFont: 'anton', bodyFont: 'archivo', headingWeight: 400, titleSize: 'xl', spacing: 'compacto', borders: 'marcado' }),
      sections: [
        { type: 'portada', layout: 'bloque', tone: 'marca' },
        { type: 'productos', layout: 'cuadricula', source: 'destacados', limit: 3, columns: 3, auto: true },
        { type: 'banner', layout: 'franja', tone: 'oscuro' },
        { type: 'categorias', layout: 'mosaico' },
        { type: 'productos', layout: 'cuadricula', source: 'todos', limit: 12, columns: 4 },
      ],
    }),
  },
  {
    key: 'creative', label: 'Creative', hint: 'Collage de fotos y piezas de distintos tamaños',
    recipe: recipe({
      nav: { layout: 'categorias', tone: 'base' }, footer: { layout: 'columnas', tone: 'marca' }, card: 'sobrepuesta', head: 'izquierda',
      style: style({ background: '#F1EDFB', dark: '#241A4A', headingFont: 'syne', bodyFont: 'work', headingWeight: 700, corners: 'redondo', buttons: 'redondo', photo: 'vertical' }),
      sections: [
        { type: 'portada', layout: 'collage' },
        { type: 'productos', layout: 'mosaico', source: 'todos', limit: 7 },
        { type: 'historia', layout: 'imagen_der', tone: 'marca' },
        { type: 'categorias', layout: 'circulos' },
        { type: 'productos', layout: 'carrusel', source: 'nuevos', limit: 8, auto: true },
        { type: 'preguntas', layout: 'lista' },
      ],
    }),
  },
  {
    key: 'magazine', label: 'Magazine', hint: 'Portada de revista, titulares y artículos de producto',
    recipe: recipe({
      nav: { layout: 'centrado', tone: 'oscuro' }, footer: { layout: 'columnas', tone: 'suave' }, card: 'limpia', head: 'linea',
      style: style({ headingFont: 'newsreader', bodyFont: 'franklin', headingWeight: 600, photo: 'horizontal', buttonFill: 'contorno' }),
      sections: [
        { type: 'portada', layout: 'revista', tone: 'oscuro' },
        { type: 'productos', layout: 'destacado', source: 'destacados', limit: 5, auto: true },
        { type: 'historia', layout: 'columnas' },
        { type: 'productos', layout: 'alterno', source: 'nuevos', limit: 2, auto: true },
        { type: 'categorias', layout: 'lista' },
        { type: 'productos', layout: 'cuadricula', source: 'todos', limit: 12, columns: 4 },
        { type: 'galeria', layout: 'mosaico' },
      ],
    }),
  },
  {
    key: 'corporate', label: 'Corporate', hint: 'Orden, índice, listado detallado y contacto claro',
    recipe: recipe({
      nav: { layout: 'barra', tone: 'base' }, footer: { layout: 'columnas', tone: 'oscuro' }, card: 'ficha', head: 'linea',
      style: style({ background: '#FAFBFC', dark: '#0F2038', headingFont: 'schibsted', bodyFont: 'franklin', headingWeight: 700, titleSize: 'm', corners: 'suave', borders: 'fino', buttons: 'suave', photo: 'horizontal' }),
      sections: [
        { type: 'portada', layout: 'corporativa' },
        { type: 'puntos', layout: 'panel' },
        { type: 'categorias', layout: 'indice' },
        { type: 'productos', layout: 'lista', source: 'todos', limit: 10 },
        { type: 'historia', layout: 'imagen_izq', tone: 'suave' },
        { type: 'preguntas', layout: 'dos_columnas' },
        { type: 'informacion', layout: 'tarjeta', tone: 'oscuro' },
      ],
    }),
  },
];

/** Receta del diseño normal: el motor, con las opciones que el plan permite encima. */
export function engineRecipe(business: Business, design: StoreDesign, level: number): Recipe {
  const base = ENGINE_RECIPES[getStoreEngine(business).key];
  const s: StudioStyle = { ...base.style };
  let head = base.head;

  const theme = level >= 2 ? business.theme : undefined;
  if (theme === 'audaz') Object.assign(s, { headingWeight: 800, titleSize: 'xl', corners: 'redondo', buttons: 'redondo' });
  if (theme === 'elegante') {
    Object.assign(s, { headingWeight: 500, corners: 'recto', buttons: 'recto' });
    head = 'centrado';
  }
  if (design.font) {
    const pair = FONTS[design.font] || FONTS.clasica;
    Object.assign(s, { headingFont: pair.heading, bodyFont: pair.body, headingWeight: theme === 'elegante' ? 500 : pair.weight });
  }
  s.background = backgroundColor(design) || s.background;
  if (design.buttons) s.buttons = design.buttons;
  if (design.photo) s.photo = design.photo;

  // El dueño ordena y esconde las 4 secciones clásicas; las demás son del motor.
  const hidden = business.hiddenSections || [];
  const order = getSectionOrder(business).filter((k) => base.sections.some((x) => x.slot === k));
  const custom = !!business.sectionOrder?.length && business.sectionOrder.join() !== DEFAULT_SECTION_ORDER.join();
  const bySlot = new Map(base.sections.map((x) => [x.slot, x]));
  let next = 0;
  const sections: StudioSection[] = base.sections.map((x) => {
    const section = x.slot && custom ? bySlot.get(order[next++]) || x : x;
    return section.slot && section.slot !== 'catalogo' && hidden.includes(section.slot) ? { ...section, hidden: true } : section;
  });
  if (design.header) sections[0] = { ...sections[0], layout: design.header, tone: undefined };

  const catalog = sections.findIndex((x) => x.slot === 'catalogo');
  if (bannerHasContent(design)) sections.splice(catalog + 1, 0, { id: 'banner', type: 'banner', layout: 'completo', ...bannerContent(design) });
  if (design.gallery?.length) sections.push({ id: 'galeria', type: 'galeria', layout: 'mosaico' });
  if (design.faq?.length) sections.push({ id: 'preguntas', type: 'preguntas', layout: 'lista' });
  return { ...base, head, style: s, sections };
}

export function bannerContent(design: StoreDesign): Partial<StudioSection> {
  const { title, text, button, imageUrl, imageId } = design.banner || {};
  return { title, text, button, imageUrl, imageId };
}

export function resolveRecipe(business: Business, design: StoreDesign, level: number): Recipe {
  const normal = engineRecipe(business, design, level);
  if (level >= STUDIO_LEVEL && business.studio?.active) return normalize<Recipe>(business.studio, normal);
  return normal;
}

const CONTENT: (keyof StudioSection)[] = ['title', 'text', 'button', 'items', 'imageUrl', 'imageId'];

/** Cambia de diseño sin perder lo que la persona ya escribió o subió. */
export function applyPreset(current: StudioConfig, preset: Preset): StudioConfig {
  const pool = current.sections.filter((s) => s.type !== 'productos' && s.type !== 'categorias');
  const used = new Set<string>();
  const sections = preset.recipe.sections.map((s) => {
    const from = pool.find((x) => x.type === s.type && !used.has(x.id));
    if (!from) return { ...s };
    used.add(from.id);
    return { ...s, ...Object.fromEntries(CONTENT.filter((k) => from[k] !== undefined).map((k) => [k, from[k]])) };
  });
  // Un banner o unos puntos ya escritos no se tiran aunque el diseño nuevo no los traiga.
  const orphans = pool.filter((s) => !used.has(s.id) && ['banner', 'puntos'].includes(s.type) && (s.title || s.imageUrl || s.items?.some((i) => i.t)));
  return { ...preset.recipe, active: true, preset: preset.key, sections: [...sections, ...orphans.map((o, i) => ({ ...o, id: `${o.id}-${preset.key}-${i}` }))] };
}
