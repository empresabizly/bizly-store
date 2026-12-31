import { useState } from 'react';
import { collection, documentId, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Business } from '../types';
import { DayCounts, PaymentRow, funnel, planNumbers, sumDays } from './funnel';
import { today } from './metrics';

const RANGES = [7, 30, 90];

/** Embudo y suscriptores, para el administrador. Se carga al pedirlo, para no gastar lecturas. */
export default function GrowthPanel() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<{ days: DayCounts[]; shops: Business[]; payments: PaymentRow[]; range: number } | null>(null);
  const [state, setState] = useState<'listo' | 'cargando' | 'error'>('listo');

  async function load(range: number) {
    setDays(range);
    setState('cargando');
    try {
      const from = today(Date.now() - (range - 1) * 86400000);
      const [m, s, p] = await Promise.all([
        getDocs(query(collection(db, 'metrics'), where(documentId(), '>=', from))),
        data ? null : getDocs(query(collection(db, 'businesses'), orderBy('createdAt', 'desc'), limit(1000))),
        data ? null : getDocs(query(collection(db, 'payments'), limit(1000))),
      ]);
      setData({
        days: m.docs.map((d) => d.data() as DayCounts),
        shops: s ? s.docs.map((d) => d.data() as Business) : data!.shops,
        payments: p ? p.docs.map((d) => d.data() as PaymentRow) : data!.payments,
        range,
      });
      setState('listo');
    } catch {
      setState('error');
    }
  }

  const total = data && sumDays(data.days);
  const { rows, worst } = funnel(total || {});
  const n = data && planNumbers(data.shops, data.payments);
  const top = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <h2 className="font-heading text-lg font-semibold">Crecimiento</h2>
          <p className="text-sm text-black/60">De la visita al plan de pago. Cada persona cuenta una vez por navegador.</p>
        </div>
        <div className="flex border border-black/20 rounded-lg overflow-hidden">
          {RANGES.map((r) => (
            <button key={r} onClick={() => load(r)} aria-pressed={!!data && days === r} className={`px-4 py-2 text-sm font-medium ${data && days === r ? 'bg-bizly-dark text-white' : 'bg-white'}`}>
              {r} días
            </button>
          ))}
        </div>
      </div>
      <div className="bg-white rounded-xl border border-black/10 overflow-hidden">
        {state === 'error' ? (
          <p className="p-6 text-black/70">No se pudo cargar. Revisa que las reglas nuevas de Firestore estén publicadas.</p>
        ) : !data ? (
          <p className="p-6 text-black/70">{state === 'cargando' ? 'Cargando...' : 'Elige un periodo para ver tus números.'}</p>
        ) : (
          <>
            <ol className="p-5 sm:p-6 space-y-3">
              {rows.map((r) => (
                <li key={r.step} className="grid grid-cols-[1fr_auto] gap-x-4 text-[15px]">
                  <span>
                    {r.label}
                    {worst === r.step && <strong className="ml-2 text-red-700">Aquí se va más gente</strong>}
                  </span>
                  <span className="tabular-nums font-semibold">
                    {r.value.toLocaleString('es-MX')}
                    <span className="inline-block w-14 text-right font-normal text-black/60">{r.rate === null ? '' : `${Math.round(r.rate * 100)}%`}</span>
                  </span>
                  <span className="col-span-2 mt-1.5 h-2 bg-black/[0.07]">
                    <span className={`block h-full ${worst === r.step ? 'bg-red-600' : 'bg-bizly-green'}`} style={{ width: `${(r.value / top) * 100}%` }} />
                  </span>
                </li>
              ))}
            </ol>
            {n && (
              <dl className="grid grid-cols-2 sm:grid-cols-4 border-t border-black/10">
                {[
                  ['Tiendas creadas', n.shops], ['Con 3 productos o más', n.withProducts], ['En prueba hoy', n.trials], ['Básico vigente', n.basico],
                  ['Emprendedor vigente', n.emprendedor], ['Negocio (Studio) vigente', n.negocio], ['Volvieron a pagar', `${n.renewed} de ${n.payers}`], ['Pagaron y ya no siguen', n.lost],
                ].map(([label, value]) => (
                  <div key={label} className="p-4 sm:p-5 shadow-[0_0_0_1px_rgb(0_0_0/0.08)]">
                    <dt className="text-sm text-black/60 leading-tight">{label}</dt>
                    <dd className="mt-1 text-2xl font-bold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <p className="p-5 text-sm text-black/60 border-t border-black/10">
              Cobrado por Mercado Pago: ${n!.income.toLocaleString('es-MX')} MXN. Los planes que activas a mano cuentan como vigentes, pero no como pagos. Las
              tiendas de antes de esta versión no traen su cuenta de productos hasta que suben uno nuevo.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
