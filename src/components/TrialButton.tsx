import { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { canStartTrial, TRIAL_DAYS, TRIAL_PLAN } from '../config/plans';

/** Activa la única prueba gratis del negocio. No aparece si ya la usó. */
export default function TrialButton({ onStarted, className }: { onStarted?: () => void; className?: string }) {
  const { business, refreshBusiness } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!business || !canStartTrial(business)) return null;

  async function start() {
    if (!business) return;
    setBusy(true);
    setError('');
    try {
      await updateDoc(doc(db, 'businesses', business.id), {
        plan: TRIAL_PLAN,
        planExpiresAt: Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000,
        trialUsed: true,
      });
      await refreshBusiness();
      onStarted?.();
    } catch {
      setError('No se pudo activar la prueba. Intenta de nuevo.');
    }
    setBusy(false);
  }

  return (
    <div>
      <button
        type="button"
        onClick={start}
        disabled={busy}
        className={className || 'w-full py-3 rounded-full bg-bizly-green text-white text-sm font-semibold disabled:opacity-60'}
      >
        {busy ? 'Activando...' : `Probar gratis ${TRIAL_DAYS} días`}
      </button>
      {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
    </div>
  );
}
