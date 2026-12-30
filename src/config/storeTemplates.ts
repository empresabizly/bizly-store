/**
 * Bizly Store tiene 3 "motores de diseño" — no son componentes de página
 * separados, sino configuraciones que cambian textos, forma de botones y
 * el estilo de tarjeta de producto (ver ProductCard en Store.tsx, que lee
 * `cardStyle` de aquí para renderizar cada motor de forma distinta).
 *
 * - Bizly Fashion  → ropa, accesorios, belleza (editorial, minimalista)
 * - Bizly Food     → restaurantes, cafeterías, repostería (fotos grandes, apetitoso)
 * - Bizly Business → médicos, servicios, tecnología, empresas (corporativo, limpio)
 *
 * Agregar una categoría nueva es mapearla a uno de los 3 motores existentes
 * (o crear un 4to motor aquí) — no hay que tocar Store.tsx para eso.
 */
import { Business } from '../types';

export type EngineKey = 'fashion' | 'food' | 'restaurant' | 'business';
export type CardStyle = 'fashion' | 'food' | 'restaurant' | 'business';
export type ButtonRadius = 'full' | 'md';

export interface StoreEngine {
  key: EngineKey;
  engineName: string;
  ctaLabel: string;
  addButtonLabel: string;
  showBadges: boolean;
  showBrandModel: boolean;
  showSchedule: boolean;
  catalogSectionLabel: string;
  newArrivalsLabel: string;
  emptyStateLabel: string;
  cardStyle: CardStyle;
  buttonRadius: ButtonRadius;
}

const ENGINES: Record<EngineKey, StoreEngine> = {
  fashion: {
    key: 'fashion',
    engineName: 'Bizly Fashion',
    ctaLabel: 'Preguntar disponibilidad',
    addButtonLabel: 'Agregar',
    showBadges: true,
    showBrandModel: false,
    showSchedule: false,
    catalogSectionLabel: 'Colección',
    newArrivalsLabel: 'Nuevos lanzamientos',
    emptyStateLabel: 'Esta boutique todavía no tiene piezas cargadas.',
    cardStyle: 'fashion',
    buttonRadius: 'md',
  },
  food: {
    key: 'food',
    engineName: 'Bizly Food',
    ctaLabel: 'Pedir por WhatsApp',
    addButtonLabel: 'Agregar al pedido',
    showBadges: true,
    showBrandModel: false,
    showSchedule: true,
    catalogSectionLabel: 'Menú',
    newArrivalsLabel: 'Recién agregado al menú',
    emptyStateLabel: 'El menú todavía no tiene platillos cargados.',
    cardStyle: 'food',
    buttonRadius: 'full',
  },
  restaurant: {
    key: 'restaurant',
    engineName: 'Bizly Restaurante',
    ctaLabel: 'Ver menú',
    addButtonLabel: 'Agregar',
    showBadges: true,
    showBrandModel: false,
    showSchedule: true,
    catalogSectionLabel: 'Menú',
    newArrivalsLabel: 'Nuevo en el menú',
    emptyStateLabel: 'El menú todavía no tiene platillos cargados.',
    cardStyle: 'restaurant',
    buttonRadius: 'full',
  },
  business: {
    key: 'business',
    engineName: 'Bizly Business',
    ctaLabel: 'Solicitar cotización',
    addButtonLabel: 'Cotizar',
    showBadges: false,
    showBrandModel: true,
    showSchedule: false,
    catalogSectionLabel: 'Catálogo',
    newArrivalsLabel: 'Nuevos productos y servicios',
    emptyStateLabel: 'Todavía no hay productos o servicios publicados.',
    cardStyle: 'business',
    buttonRadius: 'md',
  },
};

const CATEGORY_TO_ENGINE: Record<string, EngineKey> = {
  alimentos: 'food',
  moda: 'fashion',
  belleza: 'fashion',
  tecnologia: 'business',
  servicios: 'business',
  hogar: 'business',
  regalos: 'fashion',
  artesanias: 'fashion',
  educacion: 'business',
  otros: 'business',
};

export const ALL_ENGINES = ENGINES;

export function getStoreEngine(business: Business): StoreEngine {
  // Si el negocio eligió una plantilla manualmente, esa gana siempre.
  if (business.templateEngine && ENGINES[business.templateEngine]) {
    return ENGINES[business.templateEngine];
  }
  const key = CATEGORY_TO_ENGINE[business.category] || 'business';
  return ENGINES[key];
}

// Secciones de contenido que el dueño puede reordenar y ocultar desde
// Configuración → Diseño → Distribución. "catalogo" no se puede ocultar
// porque es donde se hace el pedido — sí se puede mover de lugar.
export interface SectionDef {
  key: string;
  label: string;
  canHide: boolean;
}

export const SECTION_DEFS: SectionDef[] = [
  { key: 'nuevos_lanzamientos', label: 'Nuevos lanzamientos', canHide: true },
  { key: 'promociones', label: 'Promociones', canHide: true },
  { key: 'destacados', label: 'Destacados', canHide: true },
  { key: 'catalogo', label: 'Catálogo completo', canHide: false },
];

export const DEFAULT_SECTION_ORDER = SECTION_DEFS.map((s) => s.key);

export function getSectionOrder(business: Business): string[] {
  const stored = business.sectionOrder;
  if (!stored || stored.length === 0) return DEFAULT_SECTION_ORDER;
  // Por si en el futuro se agregan secciones nuevas que el negocio no tenía
  // guardadas todavía, las añadimos al final para que no desaparezcan.
  const missing = DEFAULT_SECTION_ORDER.filter((k) => !stored.includes(k));
  return [...stored, ...missing];
}

/**
 * Temas visuales — independientes del motor (Fashion/Food/Restaurante/
 * Business). El motor decide la ESTRUCTURA (qué secciones hay, cómo se
 * arma la tarjeta de producto, qué dice cada botón); el tema decide el
 * ACABADO (qué tan redondeado, qué tan grueso el texto, qué tanta sombra).
 * Cualquier negocio, sin importar su motor, puede usar cualquier tema.
 */
export type ThemeKey = 'minimalista' | 'audaz' | 'elegante';

export interface StoreTheme {
  key: ThemeKey;
  label: string;
  description: string;
  buttonRadiusClass: string; // botones de "agregar"/CTA
  cardRadiusClass: string; // tarjetas de producto
  cardShadowClass: string;
  headingWeightClass: string; // nombre del negocio en el hero
  heroNameSizeClass: string;
  accentBarWidthClass: string; // barrita de color junto a títulos de sección
  sectionHeaderWeightClass: string;
  logoShapeClass: string; // forma del contenedor del logo en el hero
}

export const THEMES: Record<ThemeKey, StoreTheme> = {
  minimalista: {
    key: 'minimalista',
    label: 'Minimalista',
    description: 'Limpio, espacios amplios, bordes suaves. El estilo de siempre.',
    buttonRadiusClass: 'rounded-full',
    cardRadiusClass: 'rounded-2xl',
    cardShadowClass: 'shadow-sm',
    headingWeightClass: 'font-extrabold',
    heroNameSizeClass: 'text-2xl sm:text-3xl',
    accentBarWidthClass: 'w-1.5',
    sectionHeaderWeightClass: 'font-bold',
    logoShapeClass: 'rounded-full',
  },
  audaz: {
    key: 'audaz',
    label: 'Audaz',
    description: 'Tipografía grande, colores fuertes, botones llamativos. Ideal para marcas jóvenes y de comida.',
    buttonRadiusClass: 'rounded-full',
    cardRadiusClass: 'rounded-3xl',
    cardShadowClass: 'shadow-lg',
    headingWeightClass: 'font-black',
    heroNameSizeClass: 'text-3xl sm:text-4xl',
    accentBarWidthClass: 'w-2.5',
    sectionHeaderWeightClass: 'font-black',
    logoShapeClass: 'rounded-full',
  },
  elegante: {
    key: 'elegante',
    label: 'Elegante',
    description: 'Refinado, espacioso, detalles finos — ideal para marcas premium o boutique.',
    buttonRadiusClass: 'rounded-md',
    cardRadiusClass: 'rounded-md',
    cardShadowClass: 'shadow-sm',
    headingWeightClass: 'font-semibold tracking-wide',
    heroNameSizeClass: 'text-2xl sm:text-3xl',
    accentBarWidthClass: 'w-1',
    sectionHeaderWeightClass: 'font-semibold tracking-wide',
    logoShapeClass: 'rounded-xl',
  },
};

export function getStoreTheme(business: Business): StoreTheme {
  return THEMES[business.theme || 'minimalista'];
}
