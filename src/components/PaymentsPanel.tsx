import { useEffect, useState } from 'react';
import { PLAN_FEATURES } from '../config/plans';
import { PaymentRow, salesNumbers } from '../growth/funnel';
import { PaymentSetup, paymentSetup } from '../utils/onlinePayment';

const STATUS: Record<string, string> = { aprobado: 'Pagado', devuelto: 'Devuelto', sin_tienda: 'Sin tienda: devuélvelo' };

/** Para el administrador: si el cobro está encendido, qué falta y los últimos pagos. */
export default function PaymentsPanel({ payments }: { payments: PaymentRow[] }) {
  const [shown, setShown] = useState(10);
  const sales = salesNumbers(payments);
  const [setup, setSetup] = useState<PaymentSetup | null | undefined>(undefined);
  useEffect(() => {
    paymentSetup().then(setSetup);
  }, []);

  const steps = setup && [
    ['Clave de Mercado Pago', setup.mercadoPago, 'Para que el dinero llegue a tu cuenta.'],
    ['Clave de Firebase', setup.firebase, 'Para que el plan se active solo al pagar.'],
  ];
  return (
    <section>
      <h2 className="font-heading text-lg font-semibold mb-4">Cobros con Mercado Pago</h2>
      <div className="bg-white rounded-xl border border-black/10 divide-y divide-black/10">
        <div className="p-5" role="status">
          <p className={`font-semibold ${setup?.activo ? 'text-green-800' : ''}`}>
            {setup === undefined ? 'Revisando...' : !setup ? 'No se pudo revisar' : setup.activo ? 'Encendidos' : 'Apagados'}
          </p>
          {setup !== undefined && (
            <p className="text-sm text-black/60 mt-1">
              {!setup
                ? 'Revisa tu internet y recarga la página.'
                : setup.mercadoPago === 'prueba'
                  ? 'Pusiste la clave de prueba. Cámbiala por la de producción para recibir dinero real.'
                  : setup.activo
                    ? 'Tu cliente paga y su plan se activa solo. Tú no tienes que hacer nada.'
                    : 'Falta conectar tu cuenta. Tus clientes ven que el pago en línea se abre muy pronto.'}
            </p>
          )}
        </div>
        {steps && !setup?.activo && (
          <ul className="divide-y divide-black/10">
            {steps.map(([label, state, why]) => (
              <li key={label} className="px-5 py-4 flex items-center justify-between gap-4">
                <span>
                  <span className="block font-medium">{label}</span>
                  <span className="block text-sm text-black/60">{why}</span>
                </span>
                <strong className={`text-sm shrink-0 ${state !== 'listo' ? 'text-red-700' : 'text-green-800'}`}>{state === 'falta' ? 'Falta' : state === 'prueba' ? 'Es la de prueba' : 'Lista'}</strong>
              </li>
            ))}
          </ul>
        )}
        {payments.length > 0 && (
          <dl className="grid grid-cols-2 divide-x divide-black/10">
            {([['Este mes', sales.month], ['En total', sales.total]] as const).map(([label, n]) => (
              <div key={label} className="p-5">
                <dt className="text-sm text-black/60">{label}</dt>
                <dd className="mt-1 text-2xl font-bold tabular-nums">${n.amount.toLocaleString('es-MX')}</dd>
                <dd className="text-[15px]">{n.count} {n.count === 1 ? 'compra' : 'compras'}</dd>
              </div>
            ))}
          </dl>
        )}
        {payments.length > 0 && (
          <ul className="divide-y divide-black/10">
            {payments.slice(0, shown).map((p, i) => (
              <li key={i} className="px-5 py-4 flex items-start justify-between gap-4 text-[15px]">
                <span className="min-w-0">
                  <span className="block font-medium truncate">{p.businessId}</span>
                  <span className="block text-sm text-black/60">
                    {p.plan && PLAN_FEATURES[p.plan]?.label}, {p.months} {p.months === 1 ? 'mes' : 'meses'}, {new Date(p.createdAt || 0).toLocaleDateString('es-MX')}
                  </span>
                </span>
                <span className="text-right shrink-0">
                  <span className="block font-semibold tabular-nums">${(p.amount || 0).toLocaleString('es-MX')}</span>
                  <span className={`block text-sm ${p.status === 'aprobado' ? 'text-black/60' : 'text-red-700'}`}>{STATUS[p.status || ''] || p.status}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        {payments.length > shown && (
          <button onClick={() => setShown(shown + 25)} className="w-full min-h-[48px] font-semibold text-bizly-green">Ver más</button>
        )}
        {payments.length > 0 && <p className="p-5 text-sm text-black/60">Es lo que pagaron tus clientes, antes de la comisión de Mercado Pago. Lo devuelto no se suma.</p>}
        {setup?.activo && payments.length === 0 && <p className="p-5 text-sm text-black/60">Aquí van a aparecer los pagos que recibas.</p>}
      </div>
    </section>
  );
}
