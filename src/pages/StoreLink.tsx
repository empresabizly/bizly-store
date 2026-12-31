import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import PanelLayout from '../components/PanelLayout';
import ShareStoreCard from '../components/ShareStoreCard';
import { PLAN_FEATURES, getPlanFeatures } from '../config/plans';
import { cleanDomain, isPlatformHost, storePath } from '../config/site';
import { usePaymentConfig } from '../utils/paymentConfig';
import { openWhatsApp } from '../utils/whatsapp';

export default function StoreLink() {
  const { business, loading, refreshBusiness } = useAuth();
  const navigate = useNavigate();
  const config = usePaymentConfig();
  const [domain, setDomain] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !business) navigate('/onboarding', { replace: true });
  }, [loading, business, navigate]);

  if (!business) {
    return <div className="min-h-screen flex items-center justify-center text-black/50">Cargando...</div>;
  }

  const allowed = getPlanFeatures(business).customDomain;
  const target = 'bizly-store.pages.dev'; // a donde apuntan los dominios propios
  const requested = business.domainRequest;

  async function request(e: FormEvent) {
    e.preventDefault();
    if (!business) return;
    const clean = cleanDomain(domain);
    if (!clean || isPlatformHost(clean)) {
      setError('Escribe un dominio tuyo, por ejemplo mitienda.com');
      return;
    }
    await save(clean);
  }

  async function save(value: string | null) {
    if (!business) return;
    setSaving(true);
    setError('');
    try {
      await updateDoc(doc(db, 'businesses', business.id), { domainRequest: value });
      await refreshBusiness();
      setDomain('');
    } catch {
      setError('No se pudo guardar. Revisa tu internet e intenta de nuevo.');
    }
    setSaving(false);
  }

  return (
    <PanelLayout active="enlace">
      <main className="max-w-4xl mx-auto px-4 sm:px-8 py-8 space-y-6">
        <h1 className="font-heading text-2xl font-bold">Enlace y dominio</h1>
        <ShareStoreCard business={business} />

        <section className="bg-white border border-black/10 rounded-xl p-5 sm:p-7">
          <h2 className="font-heading text-lg font-semibold">Tu propio dominio</h2>

          {business.customDomain ? (
            <>
              <p className="mt-2 text-[15px]">
                <strong>{business.customDomain}</strong> está conectado a tu tienda.
              </p>
              <p className="text-sm text-black/60 mt-1">
                Tu enlace {window.location.host}
                {storePath(business.slug)} también sigue funcionando.
              </p>
            </>
          ) : requested ? (
            <>
              <p className="mt-2 text-[15px]">
                Falta conectar <strong>{requested}</strong>. Son dos pasos:
              </p>
              <ol className="mt-5 space-y-5 text-[15px] list-decimal pl-5">
                <li>
                  Entra a la página donde compraste tu dominio, busca “DNS” y agrega un registro con estos datos:
                  <dl className="mt-3 border border-black/10 rounded-lg divide-y divide-black/10 text-sm">
                    {[
                      ['Tipo', 'CNAME'],
                      ['Nombre', requested.split('.')[0]],
                      ['Destino', target],
                    ].map(([k, v]) => (
                      <div key={k} className="flex gap-4 px-4 py-3">
                        <dt className="w-20 text-black/60">{k}</dt>
                        <dd className="font-mono select-all break-all">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
                <li>
                  Avísanos y lo activamos. El cambio puede tardar unas horas.
                  {config?.whatsapp && (
                    <button
                      onClick={() =>
                        openWhatsApp(
                          config.whatsapp,
                          `Hola, ya agregué el registro de mi dominio ${requested} para mi tienda ${business.name}. ¿Me lo activan?`
                        )
                      }
                      className="block mt-3 px-5 py-2.5 rounded-lg bg-bizly-green text-white text-sm font-semibold"
                    >
                      Ya lo hice, avisar
                    </button>
                  )}
                </li>
              </ol>
              <button onClick={() => save(null)} disabled={saving} className="mt-6 text-sm text-black/60 underline underline-offset-4">
                Usar otro dominio
              </button>
            </>
          ) : allowed ? (
            <>
              <p className="text-sm text-black/60 mt-1">
                Si ya compraste uno, escríbelo aquí. Tus clientes entrarán a tu tienda con tu propia dirección.
              </p>
              <form onSubmit={request} className="flex flex-col sm:flex-row gap-2 mt-5">
                <input
                  aria-label="Tu dominio"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  placeholder="mitienda.com"
                  autoCapitalize="none"
                  autoCorrect="off"
                  className="flex-1 min-w-0 px-4 py-3 border border-black/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green"
                />
                <button
                  type="submit"
                  disabled={saving || !domain.trim()}
                  className="px-6 py-3 rounded-lg bg-bizly-dark text-white text-sm font-semibold disabled:opacity-50"
                >
                  {saving ? 'Guardando...' : 'Conectar dominio'}
                </button>
              </form>
              <p className="text-sm text-black/60 mt-3">
                El dominio se compra aparte, con el proveedor que prefieras, y se renueva cada año.
              </p>
            </>
          ) : (
            <>
              <p className="text-sm text-black/60 mt-1 max-w-prose">
                En lugar de {window.location.host}
                {storePath(business.slug)}, tus clientes entran a www.tumarca.com. Viene en el plan{' '}
                {PLAN_FEATURES.negocio.label}; el dominio se compra aparte.
              </p>
              <Link to="/dashboard/plan" className="inline-block mt-5 px-6 py-3 rounded-lg bg-bizly-dark text-white text-sm font-semibold">
                Ver plan {PLAN_FEATURES.negocio.label}
              </Link>
            </>
          )}
          {error && (
            <p role="alert" className="text-sm text-red-600 mt-3">
              {error}
            </p>
          )}
        </section>
      </main>
    </PanelLayout>
  );
}
