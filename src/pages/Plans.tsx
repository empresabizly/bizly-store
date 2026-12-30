import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import DashboardNav from '../components/DashboardNav';
import TrialButton from '../components/TrialButton';
import CustomDesignCard from '../components/CustomDesignCard';
import { Business, PaymentRequest } from '../types';
import { PAID_PLANS, PLAN_FEATURES, canStartTrial, getEffectivePlan } from '../config/plans';
import { usePaymentConfig } from '../utils/paymentConfig';
import { openWhatsApp, storeAddress } from '../utils/whatsapp';

export default function Plans() {
  const { business, loading } = useAuth();
  const navigate = useNavigate();
  const config = usePaymentConfig();
  const [plan, setPlan] = useState<Business['plan'] | null>(null);
  const [months, setMonths] = useState(1);
  const [pending, setPending] = useState<PaymentRequest | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!loading && !business) navigate('/onboarding');
  }, [loading, business, navigate]);

  useEffect(() => {
    if (!business) return;
    getDoc(doc(db, 'paymentRequests', business.id))
      .then((s) => setPending(s.exists() ? (s.data() as PaymentRequest) : null))
      .catch(() => {});
  }, [business]);

  if (!business) {
    return <div className="min-h-screen flex items-center justify-center text-black/40">Cargando...</div>;
  }

  const current = getEffectivePlan(business);
  const amount = plan ? PLAN_FEATURES[plan].monthlyPrice * months : 0;
  const onlineLink = plan ? config?.links?.[plan] : undefined;
  // El enlace de cobro es por un mes; para varios meses se paga por transferencia.
  const link = onlineLink && /^https:\/\//.test(onlineLink) && (months === 1 || !config?.account) ? onlineLink : undefined;
  const canPay = !!(config && (config.account || link));

  async function sendReceipt() {
    if (!business || !plan) return;
    setSending(true);
    setError('');
    const request: PaymentRequest = {
      businessId: business.id,
      businessName: business.name,
      ownerId: business.ownerId,
      plan,
      months,
      amount,
      createdAt: Date.now(),
    };
    try {
      await setDoc(doc(db, 'paymentRequests', business.id), request);
      setPending(request);
    } catch {
      setError('No se guardó el aviso, pero puedes mandar tu comprobante por WhatsApp.');
    }
    setSending(false);
    if (config?.whatsapp) {
      openWhatsApp(
        config.whatsapp,
        [
          `Hola, ya pagué mi plan ${PLAN_FEATURES[plan].label} de Bizly Store.`,
          `Negocio: ${business.name}`,
          `Tienda: ${storeAddress(business.slug)}`,
          `Meses: ${months}`,
          `Total: $${amount} MXN`,
          'Aquí va mi comprobante:',
        ].join('\n')
      );
    }
  }

  async function copyAccount() {
    try {
      await navigator.clipboard.writeText(config?.account || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Sin permiso de portapapeles: el número se puede seleccionar a mano.
    }
  }

  return (
    <div className="min-h-screen bg-bizly-cream">
      <header className="bg-white border-b px-6 py-4">
        <h1 className="font-heading font-bold">{business.name}</h1>
      </header>
      <DashboardNav active="plan" />

      <main className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        <div>
          <h2 className="font-heading text-2xl font-bold">Elige tu plan</h2>
          <p className="text-sm text-black/60 mt-1">
            Hoy tienes el plan {PLAN_FEATURES[current].label}
            {business.planExpiresAt && business.planExpiresAt > Date.now()
              ? `, hasta el ${new Date(business.planExpiresAt).toLocaleDateString('es-MX')}`
              : ''}
            . Pagas por mes y no se renueva solo.
          </p>
        </div>

        {pending && (
          <p className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-4 text-sm">
            Recibimos tu aviso de pago del plan {PLAN_FEATURES[pending.plan].label}. Lo activamos en cuanto revisemos tu
            comprobante.
          </p>
        )}

        {canStartTrial(business) && (
          <div className="bg-white rounded-xl shadow-sm p-6 sm:flex items-center justify-between gap-6">
            <div className="mb-4 sm:mb-0">
              <p className="font-heading font-semibold">Prueba el plan Emprendedor</p>
              <p className="text-sm text-black/60 mt-1">
                Sin tarjeta. Al terminar, tu tienda sigue funcionando en el plan Gratis.
              </p>
            </div>
            <div className="shrink-0 sm:w-56">
              <TrialButton />
            </div>
          </div>
        )}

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
                <ul className="mt-4 mb-6 space-y-2 text-sm text-black/70 flex-1">
                  {f.bullets.map((b) => (
                    <li key={b} className="flex gap-2">
                      <span className="text-bizly-green font-bold">✓</span>
                      {b}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => {
                    setPlan(p);
                    setTimeout(() => document.getElementById('pago')?.scrollIntoView({ behavior: 'smooth' }), 50);
                  }}
                  className={`w-full py-2.5 rounded-full text-sm font-semibold ${
                    selected ? 'bg-bizly-green text-white' : 'bg-bizly-dark text-white'
                  }`}
                >
                  {current === p ? 'Renovar' : 'Elegir'}
                </button>
              </div>
            );
          })}
        </div>

        {plan && (
          <section id="pago" className="bg-white rounded-xl shadow-sm p-6 scroll-mt-4">
            <h3 className="font-heading font-semibold">Pagar plan {PLAN_FEATURES[plan].label}</h3>
            <div className="flex gap-2 mt-4">
              {[1, 3, 6, 12].map((m) => (
                <button
                  key={m}
                  onClick={() => setMonths(m)}
                  className={`flex-1 py-2 rounded-lg border text-sm font-medium ${
                    months === m ? 'border-bizly-green bg-bizly-green/10' : 'border-black/10'
                  }`}
                >
                  {m} {m === 1 ? 'mes' : 'meses'}
                </button>
              ))}
            </div>
            <p className="mt-5 text-sm text-black/60">
              Total: <strong className="text-2xl text-bizly-ink">${amount} MXN</strong>
            </p>

            {config === null ? (
              <p className="text-sm text-black/50 mt-4">Cargando datos de pago...</p>
            ) : !canPay ? (
              <p className="text-sm bg-black/[0.03] rounded-lg p-4 mt-4">
                {config.whatsapp
                  ? 'Escríbenos por WhatsApp y te pasamos los datos para pagar.'
                  : 'Los pagos se abren muy pronto. Mientras tanto puedes usar tu prueba gratis.'}
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                {config.account && (
                  <div className="border border-black/10 rounded-lg p-4 text-sm space-y-1">
                    <p className="font-semibold">Transferencia o depósito</p>
                    {config.bank && <p className="text-black/60">{config.bank}</p>}
                    {config.holder && <p className="text-black/60">A nombre de {config.holder}</p>}
                    <div className="flex items-center justify-between gap-3 pt-1">
                      <span className="font-mono text-base break-all">{config.account}</span>
                      <button onClick={copyAccount} className="text-xs font-semibold text-bizly-green shrink-0">
                        {copied ? 'Copiado' : 'Copiar'}
                      </button>
                    </div>
                    {config.instructions && (
                      <p className="text-black/60 pt-2 whitespace-pre-line">{config.instructions}</p>
                    )}
                  </div>
                )}
                {link && (
                    <a
                      href={link}
                      target="_blank"
                      rel="noreferrer"
                      className="block text-center py-3 rounded-full bg-bizly-dark text-white text-sm font-semibold"
                    >
                      Pagar en línea (1 mes, ${PLAN_FEATURES[plan].monthlyPrice} MXN)
                    </a>
                )}
              </div>
            )}

            {(canPay || config?.whatsapp) && (
              <button
                onClick={
                  canPay
                    ? sendReceipt
                    : () =>
                        openWhatsApp(
                          config?.whatsapp,
                          `Hola, quiero pagar el plan ${PLAN_FEATURES[plan].label} (${months} ${months === 1 ? 'mes' : 'meses'}) para ${business.name}.`
                        )
                }
                disabled={sending}
                className="w-full mt-5 py-3 rounded-full bg-bizly-green text-white text-sm font-semibold disabled:opacity-60"
              >
                {sending ? 'Enviando...' : canPay ? 'Ya pagué, mandar comprobante' : 'Escribir por WhatsApp'}
              </button>
            )}
            {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
            <p className="text-xs text-black/50 mt-4">
              Al pagar aceptas los{' '}
              <Link to="/terminos" className="underline">
                términos
              </Link>{' '}
              y la{' '}
              <Link to="/devoluciones" className="underline">
                política de devoluciones
              </Link>
              .
            </p>
          </section>
        )}

        <CustomDesignCard businessName={business.name} />

        <p className="text-sm text-black/60">
          ¿Tienes un código de acceso?{' '}
          <Link to="/dashboard/configuracion?tab=plan" className="text-bizly-green font-semibold">
            Canjéalo aquí
          </Link>
        </p>
      </main>
    </div>
  );
}
