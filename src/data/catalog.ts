/**
 * Productos y categorías en el panel del dueño. Todo cambio pasa por aquí, por dos razones:
 *  - Mueve `catalogAt` del negocio en la misma operación: así la tienda sabe que su
 *    copia guardada ya no sirve (functions/api/catalogo.js).
 *  - Se recuerdan en memoria, para no volver a leer cientos de productos en cada pantalla.
 */
import { UpdateData, collection, deleteField, doc, getDoc, getDocs, increment, query, where, writeBatch } from 'firebase/firestore';
import { db } from '../firebase/config';
import { track } from '../growth/metrics';
import { Category, Product } from '../types';

type Kind = 'products' | 'categories';
type Row = Product | Category;
const FRESH = 10 * 60000; // después se lee de nuevo, por si cambió en otro aparato
const memory = new Map<string, { at: number; rows: Promise<Row[]> }>();
const memoryKey = (kind: Kind, businessId: string) => `${kind}/${businessId}`;

function load(kind: Kind, businessId: string): Promise<Row[]> {
  const key = memoryKey(kind, businessId);
  const kept = memory.get(key);
  if (kept && Date.now() - kept.at < FRESH) return kept.rows;
  const rows = getDocs(query(collection(db, kind), where('businessId', '==', businessId))).then((snap) => {
    // Sin internet la lista llega vacía: no hay que recordarla.
    if (snap.metadata?.fromCache) memory.delete(key);
    return snap.docs.map((d) => d.data() as Row);
  });
  rows.catch(() => memory.delete(key));
  memory.set(key, { at: Date.now(), rows });
  return rows;
}
function remember(kind: Kind, businessId: string, change: (rows: Row[]) => Row[]) {
  const kept = memory.get(memoryKey(kind, businessId));
  if (kept) kept.rows = kept.rows.then(change);
}

export const loadProducts = (businessId: string) => load('products', businessId) as Promise<Product[]>;
export const loadCategories = async (businessId: string) =>
  [...((await load('categories', businessId)) as Category[])].sort((a, b) => a.createdAt - b.createdAt);

async function write(businessId: string, fill: (batch: ReturnType<typeof writeBatch>) => void, extra: object = {}) {
  const batch = writeBatch(db);
  fill(batch);
  batch.update(doc(db, 'businesses', businessId), { catalogAt: Date.now(), ...extra });
  await batch.commit();
}

async function save(kind: Kind, row: Row, extra?: object) {
  await write(row.businessId, (b) => b.set(doc(db, kind, row.id), row), extra);
  remember(kind, row.businessId, (rows) => [...rows.filter((r) => r.id !== row.id), row]);
}
/** Cambia algunos campos; undefined borra el campo. */
async function patch(kind: Kind, businessId: string, id: string, p: Partial<Product & Category>) {
  const data = Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v === undefined ? deleteField() : v]));
  await write(businessId, (b) => b.update(doc(db, kind, id), data as UpdateData<Row>));
  remember(kind, businessId, (rows) => rows.map((r) => (r.id === id ? ({ ...r, ...p } as Row) : r)));
}
async function remove(kind: Kind, businessId: string, id: string, extra?: object) {
  await write(businessId, (b) => b.delete(doc(db, kind, id)), extra);
  remember(kind, businessId, (rows) => rows.filter((r) => r.id !== id));
}

/**
 * El negocio lleva la cuenta de sus productos (productCount) en la misma operación, y las
 * reglas de Firestore la usan para hacer valer el tope del plan aunque alguien se salte la app.
 */
export async function saveProduct(p: Product, isNew = false) {
  await save('products', p, isNew ? { productCount: increment(1), lastProductId: p.id } : undefined);
  if (!isNew) return;
  const total = await loadProducts(p.businessId).then((l) => l.length, () => 0);
  track('primer_producto');
  if (total >= 3) track('activada');
}
export const patchProduct = (businessId: string, id: string, p: Partial<Product>) => patch('products', businessId, id, p);
export async function removeProduct(businessId: string, id: string) {
  // Se lee al momento: las tiendas anteriores a esta cuenta no la traen.
  const count = (await getDoc(doc(db, 'businesses', businessId))).data()?.productCount || 0;
  await remove('products', businessId, id, count > 0 ? { productCount: increment(-1), lastProductId: id } : undefined);
}
export const saveCategory = (c: Category) => save('categories', c);
export const patchCategory = (businessId: string, id: string, p: Partial<Category>) => patch('categories', businessId, id, p);
export const removeCategory = (businessId: string, id: string) => remove('categories', businessId, id);
