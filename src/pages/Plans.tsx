import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import PanelLayout from '../components/PanelLayout';
import TrialOffer from '../components/TrialOffer';
import CustomDesignCard from '../components/CustomDesignCard';
import { Business } from '../types';
import { PAID_PLANS, PLAN_FEATURES, getEffectivePlan, isTrial, planChange, planPrice, yearSaving } from '../config/plans';
import { track } from '../growth/metrics';
import PlanList from '../components/PlanList';
import { LegalLink, LegalSheet } from './Legal';
import { PendingPayment, clearPending, isPaid, readPending, savePending } from '../utils/pendingPayment';
import { PaymentStatus, checkPayment, onlinePaymentReady, startPayment } from '../utils/onlinePayment';

const RESULTS: Record<Exclude<PaymentStatus, 'ajeno'> | 'revisando' | 'error', { title: string; text: string }> = {
  revisando: { title: 'Revisando tu pago...', text: 'Tarda unos segundos. No cierres esta página.' },
  activado: { title: 'Listo, tu plan ya está activo', text: 'Ya puedes usar todo lo que incluye.' },
  pendiente: {
    title: 'Tu pago está en proceso',
    text: 'Tu plan se activa solo en cuanto Mercado Pago lo acredite. No tienes que avisarnos.',
  },
  rechazado: { title: 'El pago no pasó', text: 'No se te cobró. Intenta con otra tarjeta u otra forma de pago.' },
  devuelto: { title: 'Este pago fue devuelto', text: 'El tiempo de ese pago se quitó de tu plan.' },
  error: { title: 'Todavía no pudimos revisar tu pago', text: 'Si se acreditó, tu plan se activa solo en unos minutos.' },
};

export default function Plans() {
  const { business, loading, refreshBusiness } = useAuth();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [plan, setPlan] = useState<Business['plan'] | null>(null);
  const [months, setMonths] = useState(1);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [online, setOnline] = useState<boolean | null>(null); // Mercado Pago encendido
  const [result, setResult] = useState<PaymentStatus | 'revisando' | 'error' | null>(null);

  useEffect(() => {
    track('ver_planes');
    onlinePaymentReady().then(setOnline);
  }, []);

  const [pending, setPending] = useState<PendingPayment | null>(null);
  const businessId = business?.id;
  useEffect(() => {
    if (businessId) setPending(readPending(businessId));
  }, [businessId]);

  // Mientras falte respuesta de un pago se escucha la tienda: en cuanto se activa el plan, la pantalla cambia sola.
  useEffect(() => {
    if (!pending) return;
    return onSnapshot(
      doc(db, 'businesses', pending.businessId),
      (snap) => {
        const now = snap.data() as Business | undefined;
        if (!now || !isPaid(pending, now)) return;
        clearPending();
        setPending(null);
        setPlan(null);
        setResult('activado');
        refreshBusiness();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      () => {}
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  // Al volver a esta pestaña, el botón de pagar no debe seguir diciendo "Abriendo...".
  useEffect(() => {
    const back = () => document.visibilityState === 'visible' && setSending(false);
    window.addEventListener('pageshow', back);
    document.addEventListener('visibilitychange', back);
    return () => {
      window.removeEventListener('pageshow', back);
      document.removeEventListener('visibilitychange', back);
    };
  }, []);

  function notPaid() {
    clearPending();
    setPending(null);
  }

  // Regreso de Mercado Pago: trae el número de pago en la dirección.
  const renew = params.get('renovar') as Business['plan'] | null;
  useEffect(() => {
    if (!businessId || !renew || !PAID_PLANS.includes(renew)) return;
    setPlan(renew);
    setTimeout(() => document.getElementById('pago')?.scrollIntoView({ behavior: 'smooth' }), 200);
  }, [businessId, renew]);

  const paymentId = params.get('payment_id') || params.get('collection_id');
  const ready = !!business;
  useEffect(() => {
    if (!ready || !paymentId) return;
    if (!/^\d+$/.test(paymentId)) {
      setParams({}, { replace: true }); // regresó sin pagar
      return;
    }
    setResult('revisando');
    checkPayment(paymentId)
      .then(async (status) => {
        if (status === 'activado') await refreshBusiness();
        if (status !== 'pendiente') notPaid();
        setResult(status);
        setParams({}, { replace: true }); // recargar no lo revisa otra vez
      })
      .catch(() => setResult('error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, paymentId]);

  useEffect(() => {
    if (!loading && !business) navigate('/onboarding', { replace: true });
  }, [loading, business, navigate]);

  if (!business) {
    return <div className="min-h-screen flex items-center justify-center text-black/60">Cargando...</div>;
  }

  const current = getEffectivePlan(business);
  const change = plan && planChange(business, plan);
  const amount = plan ? planPrice(plan, months) : 0;
  async function payOnline() {
    if (!business || !plan) return;
    setSending(true);
    setError('');
    try {
      const url = await startPayment(business.id, plan, months);
      setPending(savePending(business));
      window.location.href = url;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo abrir el pago.');
      setSending(false);
    }
  }

  return (
    <PanelLayout active="plan">

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-6">
        <div>
          <h2 className="font-heading text-2xl font-bold">Elige tu plan</h2>
          <p className="text-sm text-black/60 mt-1">
            Hoy tienes el plan {PLAN_FEATURES[current].label}
            {isTrial(business) && ' de prueba'}
            {business.planExpiresAt && business.planExpiresAt > Date.now()
              ? `, hasta el ${new Date(business.planExpiresAt).toLocaleDateString('es-MX')}`
              : ''}
            . Nada se renueva ni se cobra solo.
          </p>
        </div>

        {result && result !== 'ajeno' && (
          <div
            role="status"
            className={`rounded-xl p-5 ${
              result === 'activado' ? 'bg-green-50 text-green-900' : result === 'rechazado' ? 'bg-red-50 text-red-900' : 'bg-amber-50 text-amber-900'
            }`}
          >
            <p className="font-semibold">{RESULTS[result].title}</p>
            <p className="text-sm mt-1">{RESULTS[result].text}</p>
            {result === 'error' && (
              <button onClick={() => window.location.reload()} className="mt-3 text-sm font-semibold underline underline-offset-4">
                Revisar otra vez
              </button>
            )}
          </div>
        )}

        {pending && !result && !sending && (
          <div role="status" className="rounded-xl p-5 bg-amber-50 text-amber-900">
            <p className="font-semibold">¿Ya pagaste? No pagues otra vez</p>
            <p className="text-sm mt-1">
              En cuanto Mercado Pago lo confirme, esta pantalla cambia sola y tu plan queda activo.
            </p>
            <button onClick={notPaid} className="mt-3 min-h-[44px] text-sm font-semibold underline underline-offset-4">
              Todavía no pago
            </button>
          </div>
        )}

        {/* Activar la prueba cambiaría el plan y parecería que el pago ya entró. */}
        {!pending && <TrialOffer />}

        <div className="grid md:grid-cols-3 gap-4">
          {PAID_PLANS.map((p) => {
            const f = PLAN_FEATURES[p];
            const selected = plan === p;
            return (
              <div
                key={p}
                className={`bg-white rounded-xl p-6 flex flex-col border-2 ${selected ? 'border-bizly-green' : 'border-transparent shadow-sm'}`}
              >
                <h3 className="font-heading font-semibold">{f.label}</h3>
                <p className="text-xs text-black/50 mt-0.5">{f.tagline}</p>
                <p className="mt-3">
                  <span className="text-3xl font-bold">${f.monthlyPrice}</span>
                  <span className="text-sm text-black/50"> MXN al mes</span>
                </p>
                <p className="mt-1 text-sm">
                  o ${planPrice(p, 12).toLocaleString('es-MX')} al año: <strong className="text-bizly-green">ahorras ${yearSaving(p)}</strong>
                </p>
                <div className="mt-4 mb-6 flex-1">
                  <PlanList plan={p} />
                </div>
                <button
                  onClick={() => {
                    setPlan(p);
                    track('elegir_plan');
                    setTimeout(() => document.getElementById('pago')?.scrollIntoView({ behavior: 'smooth' }), 50);
                  }}
                  className={`w-full py-2.5 rounded-full text-sm font-semibold ${
                    selected ? 'bg-bizly-green text-white' : 'bg-bizly-dark text-white'
                  }`}
                >
                  {current === p ? (isTrial(business) ? `Quedarme con ${f.label}` : 'Renovar') : 'Elegir'}
                </button>
              </div>
            );
          })}
        </div>

        {plan && (
          <section id="pago" className="bg-white rounded-xl border border-black/10 p-6 scroll-mt-4">
            <h3 className="font-heading font-semibold">Pagar plan {PLAN_FEATURES[plan].label}</h3>
            <div role="radiogroup" aria-label="Cuánto tiempo" className="mt-4 grid grid-cols-3 gap-2">
              {[1, 3, 6].map((m) => (
                <button
                  key={m}
                  role="radio"
                  aria-checked={months === m}
                  onClick={() => setMonths(m)}
                  className={`min-h-[48px] rounded-lg border font-medium ${months === m ? 'border-bizly-green bg-bizly-green/10' : 'border-black/20'}`}
                >
                  {m} {m === 1 ? 'mes' : 'meses'}
                </button>
              ))}
              <button
                role="radio"
                aria-checked={months === 12}
                onClick={() => setMonths(12)}
                className={`col-span-3 p-4 rounded-lg border-2 text-left sm:flex items-center justify-between gap-4 ${months === 12 ? 'border-bizly-green bg-bizly-green/10' : 'border-black/20'}`}
              >
                <span>
                  <span className="block font-heading font-semibold text-lg">1 año por ${planPrice(plan, 12).toLocaleString('es-MX')}</span>
                  <span className="block text-sm text-black/70">Sale en ${Math.round(planPrice(plan, 12) / 12)} al mes. Un solo pago, no se renueva solo.</span>
                </span>
                <strong className="inline-block mt-3 sm:mt-0 shrink-0 bg-bizly-lime text-bizly-dark rounded-md px-3 py-1.5">Ahorras ${yearSaving(plan).toLocaleString('es-MX')}</strong>
              </button>
            </div>
            <p className="mt-5 text-sm text-black/60">
              Total: <strong className="text-2xl text-bizly-ink">${amount.toLocaleString('es-MX')} MXN</strong>
            </p>

            {change?.kind === 'sube' && change.creditDays > 0 && (
              <p className="text-[15px] bg-bizly-green/10 rounded-lg p-4 mt-4">
                No pierdes lo que ya pagaste: lo que te queda del plan {PLAN_FEATURES[current].label} se convierte en{' '}
                <strong>{change.creditDays} {change.creditDays === 1 ? 'día' : 'días'} más</strong> de {PLAN_FEATURES[plan].label}.
              </p>
            )}
            {change?.kind === 'baja' && (
              <p className="text-[15px] bg-amber-50 text-amber-900 rounded-lg p-4 mt-4">
                Tu plan {PLAN_FEATURES[current].label} sigue pagado
                {business.planExpiresAt ? ` hasta el ${new Date(business.planExpiresAt).toLocaleDateString('es-MX')}` : ''}. Podrás cambiar a {PLAN_FEATURES[plan].label} cuando
                termine, para que no pierdas esos días.
              </p>
            )}

            {change?.kind === 'baja' ? null : online && pending && !sending && !result ? (
              <p className="text-sm bg-amber-50 text-amber-900 rounded-lg p-4 mt-4">
                Estamos esperando la respuesta de tu pago anterior. Si no lo terminaste, toca{' '}
                <button onClick={notPaid} className="font-semibold underline">Todavía no pago</button> y sigue.
              </p>
            ) : online && (
              <div className="mt-5">
                <button
                  onClick={payOnline}
                  disabled={sending}
                  className="w-full py-3.5 rounded-full bg-bizly-green text-white font-semibold disabled:opacity-60"
                >
                  {sending ? 'Abriendo Mercado Pago...' : `Pagar $${amount.toLocaleString('es-MX')} con Mercado Pago`}
                </button>
                <p className="text-sm text-black/60 mt-2 text-center">
                  Eliges cómo pagar en la página de Mercado Pago. Tu plan se activa solo al acreditarse.
                </p>
                {error && <p className="text-sm text-red-600 mt-2 text-center">{error}</p>}
              </div>
            )}

            {!online && (
              <p className="text-sm bg-black/[0.03] rounded-lg p-4 mt-4">
                {online === null
                  ? 'Cargando...'
                  : 'El pago en línea se abre muy pronto. Mientras tanto tu tienda sigue funcionando.'}
              </p>
            )}
            <p className="text-xs text-black/50 mt-4">
              Al pagar aceptas los{' '}
              <LegalLink page="terminos">
                términos
              </LegalLink>{' '}
              y la{' '}
              <LegalLink page="devoluciones">
                política de devoluciones
              </LegalLink>
              .
            </p>
          </section>
        )}

        <LegalSheet />
        <CustomDesignCard businessName={business.name} />

        <p className="text-sm text-black/60">
          ¿Tienes un código de acceso?{' '}
          <Link to="/dashboard/configuracion?tab=plan" className="text-bizly-green font-semibold">
            Canjéalo aquí
          </Link>
        </p>
      </main>
    </PanelLayout>
  );
}
