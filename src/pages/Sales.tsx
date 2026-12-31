import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import PanelLayout from '../components/PanelLayout';
import PaymentsPanel from '../components/PaymentsPanel';
import { PLAN_FEATURES, isTrial } from '../config/plans';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/config';
import GrowthPanel from '../growth/GrowthPanel';
import { PaymentRow } from '../growth/funnel';
import { reminderMessage, renewalFor } from '../growth/renewal';
import { Business } from '../types';
import { useIsAdmin } from '../utils/admin';
import { openWhatsApp } from '../utils/whatsapp';

const DAY = 86400000;

/** Lo que vende Bizly Store (los planes). Solo para el administrador; las ventas de cada tienda están en sus estadísticas. */
export default function Sales() {
  const { user } = useAuth();
  const isAdmin = useIsAdmin(user?.uid);
  const [payments, setPayments] = useState<PaymentRow[] | null>(null);
  const [ending, setEnding] = useState<Business[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    const now = Date.now();
    Promise.all([
      getDocs(query(collection(db, 'payments'), orderBy('createdAt', 'desc'), limit(500))),
      getDocs(query(collection(db, 'businesses'), where('planExpiresAt', '>', now - 14 * DAY), where('planExpiresAt', '<', now + 7 * DAY), orderBy('planExpiresAt'), limit(100))),
    ])
      .then(([p, b]) => {
        setPayments(p.docs.map((d) => d.data() as PaymentRow));
        setEnding(b.docs.map((d) => d.data() as Business).filter((x) => renewalFor(x)));
      })
      .catch(() => setFailed(true));
  }, [isAdmin]);

  if (isAdmin === false) return <Navigate to="/dashboard" replace />;
  return (
    <PanelLayout active="ventas">
      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-8">
        <div>
          <h1 className="font-heading text-2xl font-bold">Ventas de Bizly Store</h1>
          <p className="text-black/60 mt-1">Los planes que has vendido. Solo tú ves esta página.</p>
        </div>
        {failed && <p role="alert" className="bg-red-50 text-red-800 rounded-xl p-4">No se pudo cargar. Revisa tu internet y vuelve a entrar.</p>}
        {!failed && !payments && <p className="text-black/60">Cargando...</p>}
        {payments && (
          <>
            <PaymentsPanel payments={payments} />
            <section>
              <h2 className="font-heading text-lg font-semibold">Por renovar</h2>
              <p className="text-sm text-black/60 mt-1 mb-4">Vencen en 7 días o vencieron hace poco. Un mensaje tuyo ayuda más que cualquier aviso.</p>
              <div className="bg-white rounded-xl border border-black/10">
                {ending.length === 0 ? (
                  <p className="p-5 text-black/60">Hoy no hay ninguna.</p>
                ) : (
                  <ul className="divide-y divide-black/10">
                    {ending.map((b) => {
                      const r = renewalFor(b)!;
                      return (
                        <li key={b.id} className="p-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                          <div className="min-w-0">
                            <p className="font-medium truncate">{b.name}</p>
                            <p className={`text-sm ${r.level === 'aviso' ? 'text-black/60' : 'text-red-700'}`}>{r.title.replace(/^Tu /, 'Su ').replace(' tu ', ' su ')}</p>
                            <p className="text-sm text-black/60">
                              {isTrial(b) || b.trialEndsAt === b.planExpiresAt ? 'Prueba' : 'Plan'} {PLAN_FEATURES[b.plan].label}, {new Date(b.planExpiresAt!).toLocaleDateString('es-MX')}
                            </p>
                          </div>
                          {b.whatsapp && (
                            <button
                              onClick={() => openWhatsApp(b.whatsapp, reminderMessage(b, `${window.location.origin}/dashboard/plan`))}
                              className="min-h-[44px] px-5 rounded-lg border border-black/25 font-semibold text-[15px]"
                            >
                              Escribirle por WhatsApp
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </section>
            <GrowthPanel />
          </>
        )}
      </main>
    </PanelLayout>
  );
}
