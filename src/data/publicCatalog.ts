import { Category, Product } from '../types';

/** Un valor de la API de Firestore, como objeto normal. */
export function decode(v: any): any {
  if (!v) return undefined;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(decode);
  if ('mapValue' in v) return decodeFields(v.mapValue.fields);
  if ('nullValue' in v) return null;
  return v.stringValue ?? v.doubleValue ?? v.booleanValue ?? v.timestampValue;
}
const decodeFields = (fields: Record<string, any> = {}) => Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, decode(v)]));
/** runQuery contesta una lista; si no hay resultados trae un elemento sin documento. */
const rows = <T,>(list: any[]): T[] => list.filter((r) => r.document).map((r) => decodeFields(r.document.fields) as T);

/** Catálogo guardado en Cloudflare (functions/api/catalogo.js), o null si no se pudo. */
export async function fetchCatalog(businessId: string): Promise<{ products: Product[]; categories: Category[] } | null> {
  try {
    const res = await fetch(`/api/catalogo?tienda=${encodeURIComponent(businessId)}`);
    if (!res.ok || !res.headers.get('Content-Type')?.includes('json')) return null;
    const data = await res.json();
    return { products: rows<Product>(data.products), categories: rows<Category>(data.categories) };
  } catch {
    return null;
  }
}
