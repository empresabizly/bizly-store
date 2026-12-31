// Cobro de planes con Mercado Pago (Checkout Pro).
//
// Regla de oro: nunca se le cree a lo que llega de fuera. Tanto el aviso de
// Mercado Pago como el regreso del cliente traen solo un número de pago; con ese
// número se le pregunta a Mercado Pago qué pasó, y solo entonces se activa.
//
// Variables (Cloudflare Pages -> Settings -> Variables and Secrets):
//   MP_ACCESS_TOKEN, FIREBASE_SERVICE_ACCOUNT
import { PAID_PLANS, PLAN_FEATURES, paidDays, planChange, planPrice } from '../src/config/plans';
import { commit, create, readDoc, remove, serverToken, serviceAccount, update } from './_firebase.js';

const MP = 'https://api.mercadopago.com';
const DAY = 86400000;
export const MONTHS = [1, 3, 6, 12];

// Con la clave de prueba no se enciende: cualquiera con una tarjeta de prueba se
// llevaría un plan gratis en la página real.
const isTestKey = (env) => /^\s*TEST-/.test(env.MP_ACCESS_TOKEN || '');
export const paymentsOn = (env) => !!env.MP_ACCESS_TOKEN && !isTestKey(env) && !!serviceAccount(env);

/** Qué falta para cobrar. Nunca dice nada de las claves, solo si están. */
export const paymentsSetup = (env) => ({
  activo: paymentsOn(env),
  mercadoPago: !env.MP_ACCESS_TOKEN ? 'falta' : isTestKey(env) ? 'prueba' : 'listo',
  firebase: serviceAccount(env) ? 'listo' : 'falta',
});

async function mp(env, path, body) {
  const res = await fetch(MP + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${env.MP_ACCESS_TOKEN.trim()}`,
      'Content-Type': 'application/json',
      ...(body ? { 'X-Idempotency-Key': crypto.randomUUID() } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Mercado Pago respondió ${res.status} en ${path}.`);
  return res.json();
}

/** Crea la página de pago. El precio sale de plans.ts, nunca del navegador. */
export async function createCheckout(env, { business, email, plan, months, origin }) {
  if (!PAID_PLANS.includes(plan) || !MONTHS.includes(months)) throw new RangeError('Plan o meses inválidos.');
  // Las claves de prueba nuevas también empiezan con APP_USR: se reconocen por la cuenta.
  const seller = await mp(env, '/users/me').catch(() => null);
  if (seller?.tags?.includes('test_user')) throw new Error('MP_ACCESS_TOKEN es de una cuenta de prueba.');
  const amount = planPrice(plan, months);
  const back = `${origin}/dashboard/plan`;
  const preference = await mp(env, '/checkout/preferences', {
    items: [
      {
        id: `${plan}-${months}`,
        title: `Bizly Store, plan ${PLAN_FEATURES[plan].label}, ${months === 12 ? '1 año' : `${months} ${months === 1 ? 'mes' : 'meses'}`}`,
        quantity: 1,
        currency_id: 'MXN',
        unit_price: amount,
      },
    ],
    ...(email ? { payer: { email } } : {}),
    external_reference: ['bizly', business.id, plan, months, amount].join('|'),
    back_urls: { success: back, pending: back, failure: back },
    auto_return: 'approved',
    notification_url: `${origin}/api/mercadopago`,
    statement_descriptor: 'BIZLY STORE',
  });
  return preference.init_point;
}

function parseReference(reference) {
  const [tag, businessId, plan, months, amount] = String(reference || '').split('|');
  if (tag !== 'bizly' || !/^[a-z0-9-]{3,40}$/.test(businessId || '') || !PAID_PLANS.includes(plan)) return null;
  if (!MONTHS.includes(Number(months)) || !(Number(amount) > 0)) return null;
  return { businessId, plan, months: Number(months), amount: Number(amount) };
}

/** Nueva fecha de vencimiento. Lo que ya tenía pagado no se pierde (ver planChange). */
export function extend(business, plan, months, now = Date.now()) {
  const { kind, creditDays } = planChange(business, plan, now);
  const start = kind === 'renueva' ? business.planExpiresAt : now;
  return start + (paidDays(months) + creditDays) * DAY;
}

/**
 * Revisa un pago en Mercado Pago y deja el plan como corresponde. Se puede llamar
 * las veces que sea: el registro payments/{id} evita activar dos veces lo mismo.
 * Devuelve: activado | pendiente | rechazado | devuelto | ajeno
 */
export async function settlePayment(env, paymentId) {
  if (!/^\d{1,20}$/.test(String(paymentId || ''))) return { status: 'ajeno' };
  const payment = await mp(env, `/v1/payments/${paymentId}`);
  const order = payment && parseReference(payment.external_reference);
  if (!order) return { status: 'ajeno' };
  const { businessId, plan, months, amount } = order;
  const out = (status) => ({ status, businessId, plan, months });

  if (['pending', 'in_process', 'authorized', 'in_mediation'].includes(payment.status)) return out('pendiente');
  if (payment.live_mode === false) return out('rechazado'); // dinero de mentira
  const refunded = ['refunded', 'charged_back'].includes(payment.status);
  if (payment.status !== 'approved' && !refunded) return out('rechazado');
  if (!refunded && (payment.currency_id !== 'MXN' || payment.transaction_amount < amount)) return out('rechazado');

  const token = await serverToken(env);
  const record = `payments/${payment.id}`;
  // Si algo cambia justo mientras se guarda, se vuelve a leer y se intenta otra vez.
  for (let attempt = 0; attempt < 4; attempt++) {
    const [done, business] = await Promise.all([readDoc(record, token), readDoc(`businesses/${businessId}`, token)]);

    if (refunded) {
      if (!done || done.data.status === 'devuelto') return out('devuelto');
      const writes = [update(record, { status: 'devuelto', refundedAt: Date.now() }, done.updateTime)];
      // Se quita solo el tiempo que daba ese pago.
      if (business && business.data.plan === plan && business.data.planExpiresAt) {
        writes.push(
          update(`businesses/${businessId}`, { planExpiresAt: Math.max(Date.now(), business.data.planExpiresAt - paidDays(months) * DAY) }, business.updateTime)
        );
      }
      if (await commit(writes, token)) return out('devuelto');
      continue;
    }

    if (done) return out('activado');
    const row = { businessId, plan, months, amount: payment.transaction_amount, status: 'aprobado', createdAt: Date.now() };
    if (!business) {
      // Borraron la tienda: queda anotado para poder devolver el dinero.
      if (await commit([create(record, { ...row, status: 'sin_tienda' })], token)) return out('ajeno');
      continue;
    }
    const writes = [
      create(record, row),
      update(`businesses/${businessId}`, { plan, planExpiresAt: extend(business.data, plan, months) }, business.updateTime),
      remove(`paymentRequests/${businessId}`),
    ];
    if (await commit(writes, token)) return out('activado');
  }
  throw new Error('No se pudo guardar el pago después de varios intentos.');
}
