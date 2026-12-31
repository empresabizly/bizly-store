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

export interface PaymentSetup {
  activo: boolean;
  mercadoPago?: 'falta' | 'prueba' | 'listo';
  firebase?: 'falta' | 'listo';
}

/** Cómo está el cobro con Mercado Pago (functions/api/pagar.js). Null si no se pudo preguntar. */
export async function paymentSetup(): Promise<PaymentSetup | null> {
  try {
    const res = await fetch('/api/pagar');
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export const onlinePaymentReady = async () => (await paymentSetup())?.activo === true;

/** Crea el pago y devuelve la dirección de Mercado Pago a donde hay que ir. */
export async function startPayment(businessId: string, plan: string, months: number): Promise<string> {
  const { url } = await post<{ url?: string }>('/api/pagar', { businessId, plan, months });
  if (!url) throw new Error('No se pudo abrir el pago. Intenta de nuevo.');
  return url;
}

export async function checkPayment(paymentId: string): Promise<PaymentStatus> {
  return (await post<{ status: PaymentStatus }>('/api/confirmar-pago', { paymentId })).status;
}
