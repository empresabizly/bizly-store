// Aviso automático de Mercado Pago cada vez que un pago cambia (incluye los de
// OXXO, que se acreditan después). Solo se usa el número de pago: lo demás se le
// pregunta a Mercado Pago. Si algo falla se responde error para que reintente.
import { json } from '../_firebase.js';
import { paymentsOn, settlePayment } from '../_pagos.js';

export async function onRequestPost({ request, env }) {
  const { searchParams } = new URL(request.url);
  const body = await request.json().catch(() => ({}));
  const type = searchParams.get('type') || searchParams.get('topic') || body.type || body.topic;
  if (type !== 'payment') return json({ ok: true });
  if (!paymentsOn(env)) return json({ error: 'Sin configurar.' }, 503);
  const id = searchParams.get('data.id') || searchParams.get('id') || body.data?.id;
  try {
    const { status } = await settlePayment(env, id);
    return json({ ok: true, status });
  } catch (e) {
    console.error('mercadopago:', id, e.message);
    return json({ error: 'No se pudo procesar.' }, 500);
  }
}
