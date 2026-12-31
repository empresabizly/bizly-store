/** Cuentas del embudo para el administrador. Todo sale de datos guardados; lo que no se puede saber, se dice. */
import { getEffectivePlan, isTrial } from '../config/plans';
import { Business } from '../types';
import { Step } from './metrics';

export type DayCounts = Partial<Record<Step, number>>;
export interface PaymentRow {
  businessId?: string;
  plan?: Business['plan'];
  months?: number;
  amount?: number;
  status?: string;
  createdAt?: number;
}

export const FUNNEL: { step: Step; label: string }[] = [
  { step: 'visita', label: 'Visitaron la página' },
  { step: 'clic_crear', label: 'Tocaron "Crear mi tienda"' },
  { step: 'registro', label: 'Crearon su cuenta' },
  { step: 'tienda', label: 'Crearon su tienda' },
  { step: 'primer_producto', label: 'Subieron un producto' },
  { step: 'activada', label: 'Llegaron a 3 productos' },
  { step: 'compartio', label: 'Compartieron su tienda' },
  { step: 'elegir_plan', label: 'Eligieron un plan de pago' },
];

export function sumDays(days: DayCounts[]): Record<Step, number> {
  const out = {} as Record<Step, number>;
  days.forEach((d) => (Object.keys(d) as Step[]).forEach((k) => (out[k] = (out[k] || 0) + Number(d[k] || 0))));
  return out;
}

/** Cada paso con el porcentaje que siguió desde el anterior. `worst` es donde más gente se queda. */
export function funnel(total: Partial<Record<Step, number>>) {
  const rows = FUNNEL.map((f, i) => {
    const value = total[f.step] || 0;
    const before = i ? total[FUNNEL[i - 1].step] || 0 : 0;
    return { ...f, value, rate: i && before ? Math.min(1, value / before) : null };
  });
  // Con muy poca gente un porcentaje engaña.
  const solid = rows.filter((r, i) => i > 0 && r.rate !== null && rows[i - 1].value >= 20);
  const worst = solid.length ? solid.reduce((a, b) => (b.rate! < a.rate! ? b : a)).step : null;
  return { rows, worst };
}

/** Cuántos planes se han vendido y cuánto suman, en este mes y en total. Lo devuelto no cuenta. */
export function salesNumbers(payments: PaymentRow[], now = Date.now()) {
  const d = new Date(now);
  const start = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  const good = payments.filter((p) => p.status === 'aprobado');
  const sum = (list: PaymentRow[]) => ({ count: list.length, amount: list.reduce((t, p) => t + (p.amount || 0), 0) });
  return { month: sum(good.filter((p) => (p.createdAt || 0) >= start)), total: sum(good) };
}

export function planNumbers(shops: Business[], payments: PaymentRow[]) {
  const paidNow = (p: Business['plan']) => shops.filter((b) => getEffectivePlan(b) === p && !isTrial(b)).length;
  const good = payments.filter((p) => p.status === 'aprobado' && p.businessId);
  const byShop = new Map<string, number>();
  good.forEach((p) => byShop.set(p.businessId!, (byShop.get(p.businessId!) || 0) + 1));
  const payers = byShop.size;
  const active = new Set(shops.filter((b) => getEffectivePlan(b) !== 'gratis' && !isTrial(b)).map((b) => b.id));
  return {
    shops: shops.length,
    withProducts: shops.filter((b) => (b.productCount || 0) >= 3).length,
    trials: shops.filter((b) => isTrial(b)).length,
    basico: paidNow('basico'),
    emprendedor: paidNow('emprendedor'),
    negocio: paidNow('negocio'),
    payers,
    renewed: [...byShop.values()].filter((n) => n > 1).length,
    lost: [...byShop.keys()].filter((id) => !active.has(id)).length,
    income: good.reduce((s, p) => s + (p.amount || 0), 0),
  };
}
