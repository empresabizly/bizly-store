/**
 * Pago que se abrió en Mercado Pago y del que falta respuesta. Sirve cuando la persona
 * regresa a la pestaña que ya tenía abierta (o desde la app de Mercado Pago) en vez de
 * usar el botón de volver, que es el que trae el número de pago.
 */
import { Business } from '../types';

const KEY = 'bizly-pago';
const HOUR = 3600000;

type Current = Pick<Business, 'id' | 'plan' | 'planExpiresAt'>;
export interface PendingPayment {
  businessId: string;
  before: string; // plan y vencimiento que tenía antes de pagar
  at: number;
}

const mark = (b: Current) => `${b.plan}|${b.planExpiresAt || 0}`;
/** ¿Ya cambió su plan desde que salió a pagar? */
export const isPaid = (p: PendingPayment, b: Current) => p.businessId === b.id && p.before !== mark(b) && (b.planExpiresAt || 0) > p.at;

export function savePending(b: Current) {
  const p: PendingPayment = { businessId: b.id, before: mark(b), at: Date.now() };
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // Sin almacenamiento queda el regreso normal de Mercado Pago.
  }
  return p;
}

export function readPending(businessId: string, now = Date.now()): PendingPayment | null {
  try {
    const p: PendingPayment | null = JSON.parse(localStorage.getItem(KEY) || 'null');
    return p && p.businessId === businessId && now - p.at < HOUR ? p : null;
  } catch {
    return null;
  }
}

export function clearPending() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Vence solo en una hora.
  }
}
