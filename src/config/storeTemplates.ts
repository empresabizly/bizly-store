/**
 * Los 4 motores de Bizly Store. Aquí van sus TEXTOS y qué datos muestran; su
 * COMPOSICIÓN (portada, secciones, tarjeta, menú) está en recipes.ts.
 *
 * - Bizly Fashion      → ropa, accesorios, belleza
 * - Bizly Food         → comida para llevar, postres, cafeterías
 * - Bizly Restaurante  → restaurantes con carta
 * - Bizly Business     → tecnología, servicios, empresas
 */
import { Business } from '../types';

export type EngineKey = 'fashion' | 'food' | 'restaurant' | 'business';

export interface StoreEngine {
  key: EngineKey;
  engineName: string;
  ctaLabel: string; // botón principal de la portada
  collectionsLabel: string;
  featuredLabel: string;
  hint: string;
  addButtonLabel: string;
  showBadges: boolean;
  showBrandModel: boolean;
  showSchedule: boolean;
  catalogSectionLabel: string;
  newArrivalsLabel: string;
  emptyStateLabel: string;
}

const ENGINES: Record<EngineKey, StoreEngine> = {
  fashion: {
    key: 'fashion',
    engineName: 'Bizly Fashion',
    ctaLabel: 'Ver la colección',
    collectionsLabel: 'Colecciones',
    featuredLabel: 'Destacados',
    hint: 'Boutique: fotos altas, mucho aire y productos por colección',
    addButtonLabel: 'Agregar',
    showBadges: true,
    showBrandModel: false,
    showSchedule: false,
    catalogSectionLabel: 'Colección',
    newArrivalsLabel: 'Nuevos lanzamientos',
    emptyStateLabel: 'Esta boutique todavía no tiene piezas cargadas.',
  },
  food: {
    key: 'food',
    engineName: 'Bizly Food',
    ctaLabel: 'Ver el menú',
    collectionsLabel: '¿Qué se te antoja?',
    featuredLabel: 'Los favoritos de la casa',
    hint: 'Mostrador: comida al frente, con precio y botón para agregar',
    addButtonLabel: 'Agregar al pedido',
    showBadges: true,
    showBrandModel: false,
    showSchedule: true,
    catalogSectionLabel: 'Menú',
    newArrivalsLabel: 'Recién agregado al menú',
    emptyStateLabel: 'El menú todavía no tiene platillos cargados.',
  },
  restaurant: {
    key: 'restaurant',
    engineName: 'Bizly Restaurante',
    ctaLabel: 'Ver la carta',
    collectionsLabel: 'La carta',
    featuredLabel: 'Especialidades',
    hint: 'Portada de cine, especialidades, carta y horarios',
    addButtonLabel: 'Agregar',
    showBadges: true,
    showBrandModel: false,
    showSchedule: true,
    catalogSectionLabel: 'Menú',
    newArrivalsLabel: 'Nuevo en el menú',
    emptyStateLabel: 'El menú todavía no tiene platillos cargados.',
  },
  business: {
    key: 'business',
    engineName: 'Bizly Business',
    ctaLabel: 'Ver catálogo',
    collectionsLabel: 'Líneas de producto',
    featuredLabel: 'Destacados',
    hint: 'Corporativo: índice, fichas con marca y modelo, contacto',
    addButtonLabel: 'Cotizar',
    showBadges: false,
    showBrandModel: true,
    showSchedule: false,
    catalogSectionLabel: 'Catálogo',
    newArrivalsLabel: 'Nuevos productos y servicios',
    emptyStateLabel: 'Todavía no hay productos o servicios publicados.',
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
 * Acabados: ajustan peso de letra, esquinas y centrado sobre cualquier motor
 * (los aplica engineRecipe en recipes.ts). "minimalista" = el del motor.
 */
export type ThemeKey = 'minimalista' | 'audaz' | 'elegante';

export const THEMES: Record<ThemeKey, { label: string }> = {
  minimalista: { label: 'El de la plantilla' },
  audaz: { label: 'Audaz' },
  elegante: { label: 'Elegante' },
};
