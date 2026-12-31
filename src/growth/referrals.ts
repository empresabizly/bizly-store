/**
 * Invitaciones. El código de cada tienda es su propio enlace: /registro?invita=mi-tienda.
 * referrals/{tienda nueva} guarda quién la invitó, una sola vez; las reglas de Firestore
 * impiden invitarse a uno mismo, cambiarlo o crearlo después de los primeros días.
 * El avance no se guarda: se calcula con lo que la tienda invitada hizo de verdad.
 * No hay recompensas: falta decidirlas (ver TRASPASO.md).
 */
import { collection, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { getEffectivePlan, isTrial } from '../config/plans';
import { db } from '../firebase/config';
import { Business } from '../types';

export const ACTIVE_PRODUCTS = 3;
export interface Referral {
  businessId: string;
  referrer: string;
  createdAt: number;
}
export type ReferralState = 'creada' | 'activa' | 'con_plan';
export const STATE_LABELS: Record<ReferralState, string> = {
  creada: 'Creó su tienda',
  activa: `Ya subió ${ACTIVE_PRODUCTS} productos`,
  con_plan: 'Tiene plan de pago',
};

export const inviteUrl = (business: Pick<Business, 'slug'>) => `${window.location.origin}/registro?invita=${business.slug}`;

export async function saveReferral(created: Business, invitedBy: string) {
  if (invitedBy === created.id) return;
  try {
    const row: Referral = { businessId: created.id, referrer: invitedBy, createdAt: Date.now() };
    await setDoc(doc(db, 'referrals', created.id), row);
  } catch {
    // La invitación no era válida: la tienda se crea igual.
  }
}

export function referralState(b: Business): ReferralState {
  if (getEffectivePlan(b) !== 'gratis' && !isTrial(b)) return 'con_plan';
  return (b.productCount || 0) >= ACTIVE_PRODUCTS ? 'activa' : 'creada';
}

export async function loadReferrals(businessId: string): Promise<{ business: Business; at: number; state: ReferralState }[]> {
  const snap = await getDocs(query(collection(db, 'referrals'), where('referrer', '==', businessId)));
  const rows = snap.docs.map((d) => d.data() as Referral).sort((a, b) => b.createdAt - a.createdAt).slice(0, 50);
  const shops = await Promise.all(rows.map((r) => getDoc(doc(db, 'businesses', r.businessId))));
  return rows.flatMap((r, i) => {
    const b = shops[i].exists() ? (shops[i].data() as Business) : null;
    return b ? [{ business: b, at: r.createdAt, state: referralState(b) }] : [];
  });
}
