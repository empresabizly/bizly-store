export interface Business {
  id: string; // = slug, usado en la URL pública
  ownerId: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  tagline?: string;
  aboutText?: string;
  deliveryInfo?: string;
  logoUrl?: string;
  logoCloudinaryId?: string;
  logoCreatedAt?: number;
  coverUrl?: string;
  coverCloudinaryId?: string;
  coverCreatedAt?: number;
  whatsapp: string;
  socialLinks?: {
    instagram?: string;
    facebook?: string;
  };
  location?: string;
  schedule?: string;
  primaryColor?: string;
  templateEngine?: 'fashion' | 'food' | 'restaurant' | 'business';
  sectionOrder?: string[];
  hiddenSections?: string[];
  theme?: 'minimalista' | 'audaz' | 'elegante';
  plan: 'gratis' | 'basico' | 'emprendedor' | 'negocio';
  planExpiresAt?: number; // si existe y ya pasó, el negocio vuelve a plan Gratis
  redeemedCodes?: string[];
  lastRedeemedCode?: string;
  trialUsed?: boolean; // ya usó su prueba gratis (no la puede repetir)
  design?: StoreDesign;
  domainRequest?: string | null; // dominio propio que pidió conectar
  customDomain?: string | null; // dominio ya conectado (solo lo escribe el administrador)
  createdAt: number;
}

export interface StoreDesign {
  font?: 'clasica' | 'editorial' | 'lujo' | 'impacto' | 'dulce' | 'artesanal';
  background?: 'crema' | 'blanco' | 'arena' | 'rosa' | 'menta' | 'cielo' | 'cacao' | 'noche' | 'propio';
  customBackground?: string;
  header?: 'tarjeta' | 'portada' | 'dividido' | 'sencillo';
  buttons?: 'redondo' | 'suave' | 'recto';
  photo?: 'cuadrada' | 'vertical' | 'horizontal';
  announcement?: string;
  banner?: { title?: string; text?: string; button?: string; imageUrl?: string; imageId?: string };
  gallery?: { url: string; id: string }[];
  faq?: { q: string; a: string }[];
}

// Datos de cobro que el administrador escribe en su panel (config/pagos).
export interface PaymentConfig {
  whatsapp?: string;
  bank?: string;
  holder?: string;
  account?: string;
  instructions?: string;
  siteHost?: string; // dirección .pages.dev, a donde apuntan los dominios propios
  links?: Partial<Record<Business['plan'], string>>; // enlace de cobro por plan (ej. Mercado Pago)
}

export interface PaymentRequest {
  businessId: string;
  businessName: string;
  ownerId: string;
  plan: Business['plan'];
  months: number;
  amount: number;
  createdAt: number;
}

export interface Product {
  id: string;
  businessId: string;
  name: string;
  description: string;
  price: number;
  category: string;
  brand?: string;
  model?: string;
  stock?: number;
  badge?: ProductBadge;
  imageUrl?: string;
  imageCloudinaryId?: string;
  imageCreatedAt?: number;
  images?: { url: string; id: string }[]; // fotos extra, además de la principal
  compareAtPrice?: number; // precio anterior; si es mayor al precio, sale como oferta
  options?: ProductOption[]; // tallas, colores, sabores...
  available: boolean;
  featured: boolean;
  createdAt: number;
}

export type ProductBadge = 'mas_vendido' | 'nuevo' | 'recomendado' | 'promocion';

export const PRODUCT_BADGE_LABELS: Record<ProductBadge, string> = {
  mas_vendido: 'Más vendido',
  nuevo: 'Nuevo',
  recomendado: 'Recomendado',
  promocion: 'Promoción',
};

export interface ProductOption {
  name: string;
  values: string[];
}

export interface CartItem {
  product: Product;
  quantity: number;
  options?: Record<string, string>;
}

export interface Category {
  id: string;
  businessId: string;
  name: string;
  imageUrl?: string;
  cloudinaryId?: string;
  createdAt: number;
}

export interface AnalyticsEvent {
  id: string;
  businessId: string;
  type: 'store_view' | 'product_view';
  productId?: string;
  createdAt: number;
}

export interface Coupon {
  id: string;
  businessId: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minOrderAmount?: number;
  expiresAt?: number;
  usageLimit?: number;
  usageCount: number;
  active: boolean;
  createdAt: number;
  sellerName?: string;
  commissionPercent?: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

export type OrderStatus = 'nuevo' | 'confirmado' | 'completado' | 'cancelado';

export interface Order {
  id: string;
  businessId: string;
  items: OrderItem[];
  total: number;
  customerName: string;
  customerPhone?: string;
  status: OrderStatus;
  createdAt: number;
  notes?: string;
  couponCode?: string;
  discountAmount?: number;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  nuevo: 'Nuevo',
  confirmado: 'Confirmado',
  completado: 'Completado',
  cancelado: 'Cancelado',
};

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  nuevo: 'bg-amber-100 text-amber-700',
  confirmado: 'bg-blue-100 text-blue-700',
  completado: 'bg-green-100 text-green-700',
  cancelado: 'bg-red-100 text-red-700',
};

export const BUSINESS_CATEGORIES = [
  { value: 'moda', label: '👕 Moda y ropa' },
  { value: 'alimentos', label: '🍔 Alimentos y restaurantes' },
  { value: 'belleza', label: '💄 Belleza' },
  { value: 'tecnologia', label: '📱 Tecnología' },
  { value: 'hogar', label: '🏠 Hogar' },
  { value: 'regalos', label: '🎁 Regalos y accesorios' },
  { value: 'artesanias', label: '🎨 Artesanías' },
  { value: 'servicios', label: '🛠 Servicios profesionales' },
  { value: 'educacion', label: '📚 Educación' },
  { value: 'otros', label: 'Otros' },
] as const;

export interface AccessCode {
  code: string;
  plan: Business['plan'];
  durationDays: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  note?: string;
  createdAt: number;
}
