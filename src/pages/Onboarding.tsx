import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { waNumber } from '../utils/whatsapp';
import { slugify, slugProblem } from '../config/site';
import { BUSINESS_CATEGORIES, Business } from '../types';

export default function Onboarding() {
  const { user, refreshBusiness } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [link, setLink] = useState<string | null>(null); // null = se arma solo con el nombre
  const [category, setCategory] = useState<string>(BUSINESS_CATEGORIES[0].value);
  const [description, setDescription] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [location, setLocation] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setError('');
    setLoading(true);

    try {
      const slug = slugify(link ?? name);
      const problem = slugProblem(slug);
      if (problem) {
        setError(problem);
        return;
      }
      if ((await getDoc(doc(db, 'businesses', slug))).exists()) {
        setError('Ese enlace ya lo tiene otra tienda. Cámbialo un poco e intenta de nuevo.');
        return;
      }
      if (waNumber(whatsapp).length < 11) {
        setError('Revisa tu WhatsApp: deben ser 10 dígitos.');
        return;
      }
      const business: Business = {
        id: slug,
        ownerId: user.uid,
        name,
        slug,
        category,
        description,
        whatsapp: waNumber(whatsapp),
        location,
        theme: 'minimalista',
        plan: 'gratis',
        createdAt: Date.now(),
      };
      // Cada negocio vive en su propio documento con id = slug
      await setDoc(doc(db, 'businesses', slug), business);
      await refreshBusiness();
      navigate('/dashboard');
    } catch (err) {
      setError('No se pudo crear tu negocio. Revisa tu internet e intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-bizly-cream flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-sm p-8">
        <h1 className="font-heading text-xl font-bold">Crea tu tienda</h1>
        <p className="text-sm text-black/50 mt-1">Después podrás cambiar todo menos el enlace.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-sm font-medium">Nombre del negocio</label>
            <input
              className="w-full mt-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Boutique Luna"
              required
            />
          </div>

          <div>
            <label htmlFor="enlace" className="text-sm font-medium">
              El enlace de tu tienda
            </label>
            <div className="flex items-center mt-1 border rounded-lg focus-within:ring-2 focus-within:ring-bizly-green overflow-hidden">
              <span className="pl-4 text-sm text-black/50 truncate max-w-[55%]">{window.location.host}/</span>
              <input
                id="enlace"
                className="flex-1 min-w-0 py-2 pr-4 font-medium focus:outline-none"
                value={link ?? slugify(name)}
                onChange={(e) => setLink(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                placeholder="mi-tienda"
                autoCapitalize="none"
                maxLength={40}
              />
            </div>
            <p className="text-xs text-black/50 mt-1">Es el que vas a compartir. Elígelo bien: después no se cambia.</p>
          </div>

          <div>
            <label className="text-sm font-medium">Categoría</label>
            <select
              className="w-full mt-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green bg-white"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {BUSINESS_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium">Descripción</label>
            <textarea
              className="w-full mt-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Cuéntanos qué vendes"
            />
          </div>

          <div>
            <label className="text-sm font-medium">WhatsApp (10 dígitos)</label>
            <input
              className="w-full mt-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="33 1234 5678"
              required
            />
          </div>

          <div>
            <label className="text-sm font-medium">Ubicación (opcional)</label>
            <input
              className="w-full mt-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Guadalajara, Jalisco"
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-bizly-green text-white font-semibold disabled:opacity-60"
          >
            {loading ? 'Creando tienda...' : 'Crear mi tienda'}
          </button>
        </form>
      </div>
    </div>
  );
}
