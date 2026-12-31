import { FormEvent, useState } from 'react';
import { CloudinaryUploadResult } from '../cloudinary/upload';
import { getPlanFeatures } from '../config/plans';
import { saveProduct } from '../data/catalog';
import { Business, Product } from '../types';
import ProductImageUploader from './ProductImageUploader';

/** Alta corta: foto, nombre y precio. Lo demás se completa después en Productos. */
export default function QuickProduct({ business, count, onSaved }: { business: Business; count: number; onSaved: (p: Product) => void }) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [photo, setPhoto] = useState<CloudinaryUploadResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (count >= getPlanFeatures(business).maxProducts) return null;

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const now = Date.now();
    const product: Product = {
      id: `${business.id}-${now}`, businessId: business.id, name: name.trim(), description: '', price: Number(price), category: '',
      available: true, featured: count < 3, createdAt: now,
      ...(photo ? { imageUrl: photo.url, imageCloudinaryId: photo.cloudinaryId, imageCreatedAt: now } : {}),
    };
    try {
      await saveProduct(product, true);
      onSaved(product);
    } catch {
      setError('No se guardó. Revisa tu internet e intenta de nuevo.');
    }
    setBusy(false);
  }

  const input = 'w-full mt-1.5 px-4 py-3 text-base border border-black/25 rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green';
  return (
    <form onSubmit={save} className="mt-6 border border-black/15 rounded-xl p-5 sm:p-6">
      <ProductImageUploader currentImageUrl={photo?.url} onUploaded={setPhoto} onRemoved={() => setPhoto(null)} />
      <p className="mt-2 text-sm text-black/60">Junto a una ventana y con fondo liso se ve mejor.</p>
      <label className="block mt-5 font-medium">
        Nombre del producto
        <input className={input} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
      </label>
      <label className="block mt-4 font-medium">
        Precio en pesos
        <input className={input} type="number" inputMode="decimal" min="1" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required />
      </label>
      {error && <p role="alert" className="mt-4 text-red-700 font-medium">{error}</p>}
      <button type="submit" disabled={busy} className="mt-5 w-full min-h-[52px] rounded-lg bg-bizly-lime text-bizly-dark font-heading font-semibold text-lg disabled:opacity-60">
        {busy ? 'Guardando...' : count ? 'Agregar otro producto' : 'Publicar mi primer producto'}
      </button>
    </form>
  );
}
