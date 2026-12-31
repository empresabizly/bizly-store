import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { loadProducts } from '../data/catalog';
import { track } from '../growth/metrics';
import { PLAN_FEATURES, TRIAL_DAYS, TRIAL_PLAN, TRIAL_PRODUCTS, canStartTrial } from '../config/plans';

const plan = PLAN_FEATURES[TRIAL_PLAN];

/** La única prueba del negocio. Se desbloquea al subir los primeros productos; no aparece si ya la usó. */
export default function TrialOffer({ onStarted, className = '' }: { onStarted?: () => void; className?: string }) {
  const { business, refreshBusiness } = useAuth();
  const [count, setCount] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const available = !!business && canStartTrial(business);
  const id = business?.id;

  useEffect(() => {
    if (!available || !id) return;
    loadProducts(id)
      .then((list) => setCount(list.length))
      .catch(() => {});
  }, [available, id]);

  if (!business || !available || count === null) return null;
  const missing = Math.max(0, TRIAL_PRODUCTS - count);

  async function start() {
    if (!business) return;
    setBusy(true);
    setError('');
    const ends = Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000;
    try {
      await updateDoc(doc(db, 'businesses', business.id), { plan: TRIAL_PLAN, planExpiresAt: ends, trialEndsAt: ends, trialUsed: true });
      track('prueba');
      await refreshBusiness();
      onStarted?.();
    } catch {
      setError('No se pudo activar la prueba. Intenta de nuevo.');
    }
    setBusy(false);
  }

  const action = 'block w-full py-3 px-5 rounded-full text-sm font-semibold text-center disabled:opacity-60';
  return (
    <section className={`bg-white rounded-xl border border-black/10 p-5 sm:p-6 sm:flex items-center justify-between gap-8 ${className}`}>
      <div>
        <h3 className="font-heading font-semibold">
          {missing ? `Desbloquea ${TRIAL_DAYS} días del diseño ${plan.label}` : `Ya puedes probar el diseño ${plan.label}`}
        </h3>
        <p className="text-sm text-black/65 mt-1 max-w-lg">
          {missing
            ? `Sube tus primeros ${TRIAL_PRODUCTS} productos y se activa sin tarjeta. Llevas ${count} de ${TRIAL_PRODUCTS}.`
            : `Foto de portada, barra de avisos y forma de botones durante ${TRIAL_DAYS} días, sin tarjeta. En la prueba sigues con ${PLAN_FEATURES.gratis.maxProducts} productos; con el plan pagado subes a ${plan.maxProducts}.`}
        </p>
      </div>
      <div className="mt-4 sm:mt-0 shrink-0 sm:w-56">
        {missing ? (
          <Link to="/dashboard/productos/nuevo" className={`${action} border border-black/20`}>
            Subir un producto
          </Link>
        ) : (
          <button type="button" onClick={start} disabled={busy} className={`${action} bg-bizly-green text-white`}>
            {busy ? 'Activando...' : `Activar mis ${TRIAL_DAYS} días`}
          </button>
        )}
        {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
      </div>
    </section>
  );
}
