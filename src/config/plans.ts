import { Business } from '../types';

// true = cada plan solo usa lo que incluye. (false lo desbloquea todo, para pruebas.)
export const ENFORCE_PLAN_LIMITS = true;

// Prueba gratis que cada negocio puede activar UNA sola vez, sin tarjeta.
// Si cambias los días, cambia también "14" en validTrial() de firestore.rules.
export const TRIAL_DAYS = 14;
export const TRIAL_PLAN: Business['plan'] = 'emprendedor';

// Topes por plan: todo corre en servidores gratis (Cloudinary guarda las fotos y
// Firestore cuenta cada producto que se lee), así que ninguno es ilimitado.
// Si se bajan, las tiendas que ya pasaron el tope conservan lo suyo; solo no pueden agregar más.
export interface PlanFeatures {
  label: string;
  price: string;
  monthlyPrice: number;
  tagline: string;
  bullets: string[]; // lo que se le promete al cliente: solo cosas que ya funcionan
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
    bullets: ['Hasta 10 productos', '2 fotos por producto', 'Enlace propio y código QR', 'Tienda con carrito y pedidos por WhatsApp', 'Color de tu marca y 4 plantillas según tu giro', 'Cupones de descuento'],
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
    tagline: 'Dale tu toque',
    bullets: ['Hasta 60 productos', '5 fotos por producto', 'Foto de portada', 'Barra de avisos', 'Forma de botones y de fotos'],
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
    bullets: [
      'Hasta 200 productos',
      '6 fotos por producto',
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
    bullets: [
      'Todo lo del plan Emprendedor',
      'Hasta 500 productos',
      '8 fotos por producto',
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

// Plan que realmente cuenta hoy: si el plan tenía fecha de vencimiento y ya
// pasó, vuelve a Gratis. El diseño guardado no se borra: regresa al renovar.
export function getEffectivePlan(business: Business): Business['plan'] {
  if (business.planExpiresAt && business.planExpiresAt < Date.now()) return 'gratis';
  return business.plan;
}

export function getPlanFeatures(business: Business): PlanFeatures {
  const actual = PLAN_FEATURES[getEffectivePlan(business)] || PLAN_FEATURES.gratis;
  if (!ENFORCE_PLAN_LIMITS) {
    return { ...PLAN_FEATURES.negocio, label: actual.label, price: actual.price };
  }
  return actual;
}

export function canStartTrial(business: Business): boolean {
  return !business.trialUsed && getEffectivePlan(business) === 'gratis';
}

export const PLAN_ORDER: Business['plan'][] = ['gratis', 'basico', 'emprendedor', 'negocio'];
export const PAID_PLANS: Business['plan'][] = ['basico', 'emprendedor', 'negocio'];
