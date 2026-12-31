// Cobro de planes. GET dice si está encendido; POST crea la página de pago.
import { getUser, json, readDoc } from '../_firebase.js';
import { createCheckout, paymentsOn, paymentsSetup } from '../_pagos.js';

export const onRequestGet = ({ env }) => json(paymentsSetup(env));

export async function onRequestPost({ request, env }) {
  if (!paymentsOn(env)) return json({ error: 'El pago en línea todavía no está encendido.' }, 503);
  const body = await request.json().catch(() => ({}));
  try {
    const user = await getUser(request);
    if (!user) return json({ error: 'Vuelve a iniciar sesión para pagar.' }, 401);
    if (!/^[a-z0-9-]{3,40}$/.test(String(body.businessId))) return json({ error: 'Esa tienda no existe.' }, 400);
    const business = await readDoc(`businesses/${body.businessId}`);
    if (!business || business.data.ownerId !== user.uid) return json({ error: 'Esa tienda no es tuya.' }, 403);
    if (business.data.plan !== 'gratis' && !business.data.planExpiresAt) {
      return json({ error: 'Tu plan ya está activo y no vence. No necesitas pagar.' }, 409);
    }
    const url = await createCheckout(env, {
      business: { id: body.businessId },
      email: user.email,
      plan: body.plan,
      months: Number(body.months),
      origin: new URL(request.url).origin,
    });
    return json({ url });
  } catch (e) {
    if (e instanceof RangeError) return json({ error: e.message }, 400);
    console.error('pagar:', e.message);
    return json({ error: 'No se pudo abrir el pago. Intenta de nuevo en un momento.' }, 502);
  }
}
