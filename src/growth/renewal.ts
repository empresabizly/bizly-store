/** Cuándo recordarle a una tienda que renueve, y con qué palabras. Solo dice lo que de verdad cambia al vencer. */
import { PLAN_FEATURES, isTrial, planPrice, trialEnded, yearSaving } from '../config/plans';
import { Business } from '../types';

const DAY = 86400000;
export const WARN_DAYS = 7;
export const URGENT_DAYS = 3;
const AFTER_DAYS = 14; // después de vencer se deja de insistir

export interface Renewal {
  level: 'aviso' | 'urgente' | 'vencido';
  daysLeft: number; // negativo si ya venció
  title: string;
  text: string;
  action: string;
}

const inDays = (n: number) => (n <= 0 ? 'hoy' : n === 1 ? 'mañana' : `en ${n} días`);

export function renewalFor(b: Business, now = Date.now()): Renewal | null {
  if (b.plan === 'gratis' || !b.planExpiresAt) return null; // gratis, o plan sin vencimiento
  const daysLeft = Math.ceil((b.planExpiresAt - now) / DAY) - 1; // 0 = vence dentro de 24 horas
  const plan = PLAN_FEATURES[b.plan];
  const free = PLAN_FEATURES.gratis;

  if (b.planExpiresAt <= now) {
    if (now - b.planExpiresAt > AFTER_DAYS * DAY) return null;
    return trialEnded(b)
      ? { level: 'vencido', daysLeft, title: 'Terminó tu prueba', text: `Tu tienda sigue abierta y tu diseño está guardado. Recupéralo por $${plan.monthlyPrice} al mes.`, action: 'Recuperar mi diseño' }
      : { level: 'vencido', daysLeft, title: `Tu plan ${plan.label} venció`, text: `Tu tienda sigue abierta con el diseño gratis. Tus productos y tu diseño están guardados: vuelven al renovar.`, action: 'Renovar mi plan' };
  }
  if (isTrial(b)) {
    if (daysLeft >= URGENT_DAYS) return null;
    return { level: 'urgente', daysLeft, title: `Tu prueba termina ${inDays(daysLeft)}`, text: `Quédate con tu diseño y sube a ${plan.maxProducts} productos por $${plan.monthlyPrice} al mes.`, action: 'Quedarme con el plan' };
  }
  if (daysLeft >= WARN_DAYS) return null;
  return {
    level: daysLeft < URGENT_DAYS ? 'urgente' : 'aviso',
    daysLeft,
    title: `Tu plan ${plan.label} vence ${inDays(daysLeft)}`,
    text: `Si no renuevas, tu tienda vuelve al diseño gratis y ya no podrás agregar más de ${free.maxProducts} productos. Si renuevas hoy, conservas los días que te quedan. Por año pagas $${planPrice(b.plan, 12).toLocaleString('es-MX')} y ahorras $${yearSaving(b.plan)}.`,
    action: 'Renovar mi plan',
  };
}

/** Mensaje para que el administrador le recuerde por WhatsApp. */
export function reminderMessage(b: Business, link: string, now = Date.now()): string {
  const r = renewalFor(b, now);
  if (!r) return '';
  return `Hola, te escribo de Bizly Store sobre tu tienda ${b.name}. ${r.title}. ${r.text}\n\nLo haces aquí: ${link}\n\n¿Te ayudo con algo de tu tienda?`;
}
