import { Business } from '../types';

// true = cada plan solo usa lo que incluye. (false lo desbloquea todo, para pruebas.)
export const ENFORCE_PLAN_LIMITS = true;

// Prueba que cada negocio activa UNA sola vez, sin tarjeta, y solo cuando ya subió
// sus primeros productos: quien llega ahí sí piensa vender. Presta el DISEÑO del plan;
// los topes de productos y fotos siguen siendo los de Gratis, para que nadie llene los
// servidores en la prueba y se lo quede gratis.
// Si cambias los días o el plan, cambia también validTrial() de firestore.rules.
export const TRIAL_DAYS = 7;
export const TRIAL_PLAN: Business['plan'] = 'basico';
export const TRIAL_PRODUCTS = 3;

// Topes por plan: todo corre en servidores gratis (Cloudinary guarda las fotos y
// Firestore cuenta cada producto que se lee), así que ninguno es ilimitado.
// Si se bajan, las tiendas que ya pasaron el tope conservan lo suyo; solo no pueden agregar más.
export interface PlanFeatures {
  label: string;
  price: string;
  monthlyPrice: number;
  tagline: string;
  adds: string[]; // lo que este plan suma al anterior (los topes y lo heredado los pone planIncludes)
  maxProducts: number;
  maxPhotos: number; // fotos por producto, contando la principal
  removeBranding: boolean; // quita "Creado con Bizly Store" de la tienda pública
  customCover: boolean; // subir imagen de portada
  advancedStats: boolean; // estadísticas de visitas/ventas
  customDomain: boolean; // conectar www.sumarca.com
  designLevel: 0 | 1 | 2 | 3; // qué tanto puede personalizar su diseño (ver design.ts)
}

export const PLAN_FEATURES: Record<Business['plan'], PlanFeatures> = {
  gratis: {
    label: 'Gratis',
    price: '$0 MXN',
    monthlyPrice: 0,
    tagline: 'Para empezar a vender hoy',
    adds: ['Enlace propio y código QR', 'Tienda con carrito y pedidos por WhatsApp', 'Color de tu marca y 4 plantillas según tu giro', 'Cupones de descuento'],
    maxProducts: 10,
    maxPhotos: 2,
    removeBranding: false,
    customCover: false,
    advancedStats: false,
    customDomain: false,
    designLevel: 0,
  },
  basico: {
    label: 'Básico',
    price: '$49 MXN/mes',
    monthlyPrice: 49,
    tagline: 'Más productos por menos de $2 al día',
    adds: ['Foto de portada', 'Barra de avisos', 'Forma de botones y de fotos'],
    maxProducts: 60,
    maxPhotos: 5,
    removeBranding: false,
    customCover: true,
    advancedStats: false,
    customDomain: false,
    designLevel: 1,
  },
  emprendedor: {
    label: 'Emprendedor',
    price: '$129 MXN/mes',
    monthlyPrice: 129,
    tagline: 'Tu tienda con diseño de marca',
    adds: [
      '8 estilos completos listos para usar',
      'Tipografías, fondos y encabezados',
      'Banner de promoción',
      'Estadísticas de visitas y ventas',
      'Sin la marca Bizly',
    ],
    maxProducts: 200,
    maxPhotos: 6,
    removeBranding: true,
    customCover: true,
    advancedStats: true,
    customDomain: false,
    designLevel: 2,
  },
  negocio: {
    label: 'Negocio',
    price: '$299 MXN/mes',
    monthlyPrice: 299,
    tagline: 'Diseña una tienda que solo sea tuya',
    adds: [
      'BIZLY STUDIO: editor visual de tu tienda',
      '8 diseños premium con estructura distinta',
      'Agrega, mueve y cambia cada sección',
      'Tu propio dominio (se compra aparte)',
      'Galería de fotos y preguntas frecuentes',
    ],
    maxProducts: 500,
    maxPhotos: 8,
    removeBranding: true,
    customCover: true,
    advancedStats: true,
    customDomain: true,
    designLevel: 3,
  },
};

// Pago anual: un año completo al precio de estos meses. Es el único descuento; lo usan
// la página, el cobro (functions/_pagos.js) y los avisos. 12 = sin descuento.
export const YEAR_COSTS_MONTHS = 10;

/** Lo que se cobra por un plan según los meses que paga. */
export function planPrice(plan: Business['plan'], months: number): number {
  return PLAN_FEATURES[plan].monthlyPrice * (months === 12 ? YEAR_COSTS_MONTHS : months);
}

/** Lo que se ahorra al pagar el año, contra pagar mes por mes. */
export function yearSaving(plan: Business['plan']): number {
  return PLAN_FEATURES[plan].monthlyPrice * 12 - planPrice(plan, 12);
}

/** Días que da un pago: el mes es de 30 y el año, de 365. */
export const paidDays = (months: number) => (months === 12 ? 365 : months * 30);

// Plan que realmente cuenta hoy: si el plan tenía fecha de vencimiento y ya
// pasó, vuelve a Gratis. El diseño guardado no se borra: regresa al renovar.
export function getEffectivePlan(business: Business): Business['plan'] {
  if (business.planExpiresAt && business.planExpiresAt < Date.now()) return 'gratis';
  return business.plan;
}

export function getPlanFeatures(business: Business): PlanFeatures {
  const actual = PLAN_FEATURES[getEffectivePlan(business)] || PLAN_FEATURES.gratis;
  if (isTrial(business)) {
    const { maxProducts, maxPhotos } = PLAN_FEATURES.gratis;
    return { ...actual, label: `${actual.label} de prueba`, maxProducts, maxPhotos };
  }
  if (!ENFORCE_PLAN_LIMITS) {
    return { ...PLAN_FEATURES.negocio, label: actual.label, price: actual.price };
  }
  return actual;
}

/** ¿El plan de hoy es la prueba? Al pagar cambia la fecha de vencimiento y deja de serlo. */
export function isTrial(business: Business): boolean {
  return !!business.trialEndsAt && business.trialEndsAt === business.planExpiresAt && business.trialEndsAt > Date.now();
}

/** ¿Se le acabó la prueba y no ha pagado? */
export function trialEnded(business: Business): boolean {
  return !!business.trialEndsAt && business.trialEndsAt === business.planExpiresAt && business.trialEndsAt <= Date.now();
}

export function canStartTrial(business: Business): boolean {
  return !business.trialUsed && getEffectivePlan(business) === 'gratis';
}

export const PLAN_ORDER: Business['plan'][] = ['gratis', 'basico', 'emprendedor', 'negocio'];
export const PAID_PLANS: Business['plan'][] = ['basico', 'emprendedor', 'negocio'];

export interface PlanIncludes {
  limits: string[];
  adds: string[];
  inherits: string[]; // todo lo de los planes anteriores, del más cercano al más básico
  from?: string; // nombre del plan anterior
}

/** Lista completa de un plan. Cada plan incluye todo lo de los anteriores. */
export function planIncludes(plan: Business['plan']): PlanIncludes {
  const f = PLAN_FEATURES[plan];
  const before = PLAN_ORDER.slice(0, PLAN_ORDER.indexOf(plan)).reverse();
  return {
    limits: [`Hasta ${f.maxProducts} productos`, `${f.maxPhotos} fotos por producto`],
    adds: f.adds,
    inherits: before.flatMap((p) => PLAN_FEATURES[p].adds),
    from: before[0] && PLAN_FEATURES[before[0]].label,
  };
}

type PlanState = Pick<Business, 'plan'> & Partial<Pick<Business, 'planExpiresAt' | 'trialEndsAt'>>;

/** Fecha hasta la que tiene un plan que no es la prueba, o 0. Infinity si no vence. */
export function paidUntil(b: PlanState, now = Date.now()): number {
  if (b.plan === 'gratis') return 0;
  if (!b.planExpiresAt) return Infinity;
  return b.planExpiresAt > now && b.trialEndsAt !== b.planExpiresAt ? b.planExpiresAt : 0;
}

/**
 * Qué pasa con su tiempo vigente si paga otro plan. Nunca se le quita lo que ya pagó:
 * si renueva, se suma; si sube, lo que le queda se convierte en días del plan nuevo
 * según el precio; si quiere bajar, espera a que termine el que tiene.
 */
export function planChange(b: PlanState, plan: Business['plan'], now = Date.now()): { kind: 'nuevo' | 'renueva' | 'sube' | 'baja'; creditDays: number } {
  const until = paidUntil(b, now);
  // La prueba del mismo plan también se suma al pagar, como siempre.
  if (b.plan === plan && (b.planExpiresAt || 0) > now) return { kind: 'renueva', creditDays: 0 };
  if (!until) return { kind: 'nuevo', creditDays: 0 };
  if (PLAN_ORDER.indexOf(plan) < PLAN_ORDER.indexOf(b.plan)) return { kind: 'baja', creditDays: 0 };
  const days = until === Infinity ? 0 : (until - now) / 86400000;
  return { kind: 'sube', creditDays: Math.ceil((days * PLAN_FEATURES[b.plan].monthlyPrice) / PLAN_FEATURES[plan].monthlyPrice) };
}

/** ¿Canjear este código le quitaría tiempo o plan a alguien que ya tiene uno vigente? */
export function codeWouldHurt(b: PlanState, plan: Business['plan'], days: number, now = Date.now()): boolean {
  const until = paidUntil(b, now);
  return !!until && (until > now + days * 86400000 || PLAN_ORDER.indexOf(plan) < PLAN_ORDER.indexOf(b.plan));
}
