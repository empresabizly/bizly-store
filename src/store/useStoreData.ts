import { useEffect, useMemo, useState } from 'react';
import { addDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { getBusinessBySlug } from '../context/AuthContext';
import { Business, Category, Product } from '../types';
import { CategoryInfo } from './StoreContext';

export function logEvent(data: { businessId: string; type: 'store_view' | 'product_view'; productId?: string }) {
  addDoc(collection(db, 'events'), { ...data, createdAt: Date.now() }).catch(() => {});
}

/** Carga el negocio, sus productos y categorías, y cuenta la visita. */
export function useStoreData(slug: string, isPreview: boolean, onProducts: (list: Product[]) => void) {
  const [business, setBusiness] = useState<Business | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [saved, setSaved] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    async function load() {
      if (!slug) return;
      const b = await getBusinessBySlug(slug);
      if (b) {
        const [productSnap, categorySnap] = await Promise.all([
          getDocs(query(collection(db, 'products'), where('businessId', '==', b.id), where('available', '==', true))),
          getDocs(query(collection(db, 'categories'), where('businessId', '==', b.id))),
        ]);
        const list = productSnap.docs.map((d) => d.data() as Product);
        setProducts(list);
        setSaved(categorySnap.docs.map((d) => d.data() as Category).sort((x, y) => x.createdAt - y.createdAt));
        onProducts(list);

        // Una visita por sesión: recargar no cuenta otra vez ni gasta la cuota gratis.
        const seenKey = `bizly-visita-${b.id}`;
        let seen = isPreview;
        try {
          seen = seen || sessionStorage.getItem(seenKey) === '1';
          sessionStorage.setItem(seenKey, '1');
        } catch {
          // Navegación privada: se cuenta la visita y ya.
        }
        if (!seen) logEvent({ businessId: b.id, type: 'store_view' });
      }
      setBusiness(b);
      setLoading(false);
    }
    load().catch(() => {
      setFailed(true);
      setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  // Primero en el orden que puso el dueño; después las que solo existen en productos.
  const categories = useMemo<CategoryInfo[]>(() => {
    const used = Array.from(new Set(products.map((p) => p.category).filter(Boolean)));
    const ordered = saved.map((c) => c.name).filter((n) => used.includes(n));
    const names = Array.from(new Set([...ordered, ...used]));
    const hero = products.find((p) => p.featured && p.imageUrl) || products.find((p) => p.imageUrl);
    return names.map((name) => ({
      name,
      count: products.filter((p) => p.category === name).length,
      image:
        saved.find((c) => c.name === name)?.imageUrl ||
        products.find((p) => p.category === name && p.imageUrl && p.id !== hero?.id)?.imageUrl ||
        products.find((p) => p.category === name && p.imageUrl)?.imageUrl,
    }));
  }, [products, saved]);

  return { business, products, categories, loading, failed };
}
