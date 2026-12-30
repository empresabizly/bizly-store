import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, query, where, getDocs, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { Product } from '../types';
import { getPlanFeatures } from '../config/plans';
import PanelLayout from '../components/PanelLayout';
import { deleteCloudinaryImage } from '../cloudinary/deleteImage';

export default function Dashboard() {
  const { user, business, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'todos' | 'disponible' | 'agotado'>('todos');
  const [categoryFilter, setCategoryFilter] = useState('todas');

  useEffect(() => {
    if (!authLoading && user && !business) {
      navigate('/onboarding');
    }
  }, [authLoading, user, business, navigate]);

  useEffect(() => {
    async function load() {
      if (!business) return;
      const q = query(collection(db, 'products'), where('businessId', '==', business.id));
      const snap = await getDocs(q);
      setProducts(snap.docs.map((d) => d.data() as Product));
      setLoadingProducts(false);
    }
    load();
  }, [business]);

  async function handleDelete(productId: string) {
    if (!confirm('¿Eliminar este producto?')) return;
    const product = products.find((p) => p.id === productId);
    await deleteDoc(doc(db, 'products', productId));
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    [product?.imageCloudinaryId, ...(product?.images || []).map((i) => i.id)].forEach((id) => deleteCloudinaryImage(id));
  }

  async function toggleAvailable(product: Product) {
    const newValue = !product.available;
    await updateDoc(doc(db, 'products', product.id), { available: newValue });
    setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, available: newValue } : p)));
  }

  if (authLoading || !business) {
    return <div className="min-h-screen flex items-center justify-center text-black/50">Cargando...</div>;
  }

  const planFeatures = getPlanFeatures(business);
  const atLimit = products.length >= planFeatures.maxProducts;
  const categories = Array.from(new Set(products.map((p) => p.category).filter(Boolean)));
  const filteredProducts = products.filter((p) => {
    const statusOk =
      statusFilter === 'todos' ||
      (statusFilter === 'disponible' && p.available) ||
      (statusFilter === 'agotado' && !p.available);
    const categoryOk = categoryFilter === 'todas' || p.category === categoryFilter;
    return statusOk && categoryOk;
  });

  return (
    <PanelLayout active="productos">

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-heading text-2xl font-bold">Productos</h2>
            <p className="text-xs text-black/60">
              {products.length} / {planFeatures.maxProducts === Infinity ? 'ilimitados' : `${planFeatures.maxProducts} (plan ${planFeatures.label})`}
            </p>
          </div>
          <Link
            to="/dashboard/productos/nuevo"
            className={`px-4 py-2 rounded-full text-sm font-medium ${
              atLimit ? 'bg-black/10 text-black/60 pointer-events-none' : 'bg-bizly-green text-white'
            }`}
          >
            + Nuevo producto
          </Link>
        </div>

        {atLimit && (
          <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3 mb-6">
            Alcanzaste el límite de {planFeatures.maxProducts} productos del plan {planFeatures.label}. {' '}
            <Link to="/dashboard/plan" className="font-semibold underline">
              Sube de plan para agregar más
            </Link>
            .
          </p>
        )}

        {loadingProducts ? (
          <p className="text-black/60">Cargando productos...</p>
        ) : products.length === 0 ? (
          <div className="text-center py-16 text-black/60">
            <p>Todavía no tienes productos.</p>
            <Link to="/dashboard/productos/nuevo" className="text-bizly-green font-medium">
              Agrega tu primer producto
            </Link>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-2 mb-5">
              {(['todos', 'disponible', 'agotado'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setStatusFilter(f)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                    statusFilter === f ? 'bg-bizly-dark text-white border-bizly-dark' : 'bg-white text-black/50 border-black/10'
                  }`}
                >
                  {f === 'todos' ? 'Todos' : f === 'disponible' ? 'Disponibles' : 'Agotados'}
                </button>
              ))}
              {categories.length > 0 && (
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-full text-xs font-medium border bg-white text-black/50 border-black/10"
                >
                  <option value="todas">Todas las categorías</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {filteredProducts.length === 0 ? (
              <p className="text-center text-black/60 py-10">Ningún producto coincide con estos filtros.</p>
            ) : (
              <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
                {filteredProducts.map((p) => (
                  <div key={p.id} className="bg-white rounded-xl border border-black/10 overflow-hidden">
                    <div className="relative aspect-square bg-black/5 flex items-center justify-center text-black/20 text-xs">
                      {p.imageUrl ? (
                        <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                      ) : (
                        'Sin imagen'
                      )}
                      {p.featured && (
                        <span className="absolute top-2 left-2 bg-bizly-green text-white text-[10px] font-semibold px-2 py-1 rounded-full">
                          Destacado
                        </span>
                      )}
                    </div>
                    <div className="p-3">
                      <p className="font-medium text-sm truncate">{p.name}</p>
                      <p className="text-bizly-green font-semibold text-sm">${p.price} MXN</p>
                      {p.stock !== undefined && (
                        <p className="text-xs text-black/60">Stock: {p.stock}</p>
                      )}
                      <button
                        onClick={() => toggleAvailable(p)}
                        className={`text-xs mt-1 px-2 py-0.5 rounded-full font-medium ${
                          p.available ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                        }`}
                      >
                        {p.available ? 'Disponible' : 'Agotado'} · cambiar
                      </button>
                      <div className="flex gap-3 mt-2 text-xs">
                        <Link to={`/dashboard/productos/${p.id}`} className="text-bizly-green">
                          Editar
                        </Link>
                        <button onClick={() => handleDelete(p.id)} className="text-red-500">
                          Eliminar
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </PanelLayout>
  );
}
