// El cliente regresa de Mercado Pago: se revisa su pago en ese momento, sin
// esperar el aviso automático (que puede tardar).
import { getUser, json } from '../_firebase.js';
import { paymentsOn, settlePayment } from '../_pagos.js';

export async function onRequestPost({ request, env }) {
  if (!paymentsOn(env)) return json({ error: 'El pago en línea todavía no está encendido.' }, 503);
  const { paymentId } = await request.json().catch(() => ({}));
  try {
    if (!(await getUser(request))) return json({ error: 'Vuelve a iniciar sesión.' }, 401);
    const { status } = await settlePayment(env, paymentId);
    return json({ status });
  } catch (e) {
    console.error('confirmar-pago:', e.message);
    return json({ error: 'No se pudo revisar tu pago todavía.' }, 502);
  }
}
