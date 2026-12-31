import { auth } from '../firebase/config';

export type PaymentStatus = 'activado' | 'pendiente' | 'rechazado' | 'devuelto' | 'ajeno';

async function post<T>(url: string, body: object): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${(await auth.currentUser?.getIdToken()) || ''}` },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Algo salió mal. Intenta de nuevo.');
  return data as T;
}

/** ¿Está encendido el cobro con Mercado Pago? (functions/api/pagar.js) */
export async function onlinePaymentReady(): Promise<boolean> {
  try {
    const res = await fetch('/api/pagar');
    return res.ok && (await res.json()).activo === true;
  } catch {
    return false;
  }
}

/** Crea el pago y devuelve la dirección de Mercado Pago a donde hay que ir. */
export async function startPayment(businessId: string, plan: string, months: number): Promise<string> {
  const { url } = await post<{ url?: string }>('/api/pagar', { businessId, plan, months });
  if (!url) throw new Error('No se pudo abrir el pago. Intenta de nuevo.');
  return url;
}

export async function checkPayment(paymentId: string): Promise<PaymentStatus> {
  return (await post<{ status: PaymentStatus }>('/api/confirmar-pago', { paymentId })).status;
}
