import { createContext, useContext } from 'react';
import { Business, Product, Recipe, StoreDesign, StudioSection } from '../types';
import { StoreEngine } from '../config/storeTemplates';
import { isSoldOut, onSale } from './ui';

export interface CategoryInfo {
  name: string;
  image?: string;
  count: number;
}

/** Todo lo que una sección necesita para dibujarse. Lo arma Store.tsx una sola vez. */
export interface StoreContextValue {
  business: Business;
  base: string; // '' en un dominio propio
  engine: StoreEngine;
  recipe: Recipe;
  design: StoreDesign;
  products: Product[]; // ya ordenados: destacados primero, agotados al final
  categories: CategoryInfo[];
  cover?: string;
  preview: boolean;
  isFood: boolean;
  allLabel: string;
  isFavorite: (id: string) => boolean;
  onFavorite: (id: string) => void;
  /** Agrega directo; si el producto tiene tallas o colores, abre su página. */
  onAdd: (p: Product) => void;
}

const Context = createContext<StoreContextValue | null>(null);
export const StoreProvider = Context.Provider;

export function useStore(): StoreContextValue {
  const value = useContext(Context);
  if (!value) throw new Error('useStore se usa dentro de la tienda');
  return value;
}

/** Productos que pide una sección. */
export function pickProducts(products: Product[], section: StudioSection): Product[] {
  const source = section.source || 'todos';
  if (source.startsWith('cat:')) return products.filter((p) => p.category === source.slice(4));
  if (source === 'todos') return products;
  const live = products.filter((p) => !isSoldOut(p));
  if (source === 'ofertas') return live.filter((p) => onSale(p) || p.badge === 'promocion');
  if (source === 'destacados') return live.filter((p) => p.featured);
  return [...live].sort((a, b) => b.createdAt - a.createdAt);
}

/**
 * Por qué una sección de productos no sale (o null si sí sale). Con pocos
 * productos, repetirlos en varias secciones se ve vacío: las automáticas esperan.
 */
export function hiddenReason(products: Product[], section: StudioSection): string | null {
  const found = pickProducts(products, section).length;
  if (section.auto) {
    const min = section.source === 'nuevos' ? 8 : 5;
    if (products.length < min) return `Aparece cuando tengas ${min} productos o más, para no repetir los mismos.`;
    if (section.source === 'destacados' && found < 2) return 'Aparece cuando marques 2 productos o más como destacados.';
  }
  if (found > 0) return null;
  return section.source === 'ofertas'
    ? 'Aparece cuando un producto tenga precio de oferta.'
    : section.source === 'destacados'
    ? 'Aparece cuando marques productos como destacados.'
    : 'Aquí van tus productos en cuanto los agregues.';
}
