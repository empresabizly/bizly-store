/**
 * Tiendas de ejemplo. Se abren en /ejemplos/<clave> con el mismo código que una
 * tienda real, pero sus datos viven aquí: no gastan lecturas ni reciben pedidos.
 * Son negocios inventados; las fotos son nuestras (public/demos).
 */
import { Business, Category, Product } from '../types';
import { PRESETS } from '../config/recipes';
import { EngineKey } from '../config/storeTemplates';

export interface Demo {
  key: string;
  label: string; // giro
  store: string;
  note: string;
  engine: EngineKey; // plantilla gratis con la que empieza quien la elige
  color: string;
  bg: string; // fondo de su tarjeta en la portada
  dark?: boolean;
  studio: boolean; // true = usa un diseño de Studio
  business: Business;
  products: Product[];
  categories: Category[];
}

type Row = [name: string, category: string, price: number, photo: string, description: string, extra?: Partial<Product>];

function demo(d: Omit<Demo, 'business' | 'products' | 'categories' | 'studio'> & { category: string; tagline: string; description: string; about: string; schedule: string; preset?: string; rows: Row[] }): Demo {
  const id = `ejemplo-${d.key}`;
  const preset = PRESETS.find((p) => p.key === d.preset);
  const products = d.rows.map(([name, category, price, photo, description, extra], i) => ({
    id: `${d.key}-${i + 1}`, businessId: id, name, category, price, description, imageUrl: `/demos/${photo}.webp`,
    available: true, featured: i < 3, createdAt: 100 - i, ...extra,
  }));
  const business: Business = {
    id, slug: id, ownerId: '', name: d.store, category: d.category, tagline: d.tagline, description: d.description, aboutText: d.about,
    whatsapp: '', location: 'Guadalajara, Jalisco', schedule: d.schedule, primaryColor: d.color, templateEngine: d.engine, plan: 'negocio', createdAt: 0,
    ...(preset ? { studio: { ...preset.recipe, active: true, preset: preset.key } } : {}),
  };
  const { key, label, store, note, engine, color, bg, dark } = d;
  return { key, label, store, note, engine, color, bg, dark, studio: !!preset, business, products, categories: [] };
}

const SIZE = (...values: string[]) => ({ options: [{ name: 'Talla', values }] });

export const DEMOS: Demo[] = [
  demo({
    key: 'moda', label: 'Moda y accesorios', store: 'Casa Lirio', engine: 'fashion', color: '#7A3019', bg: '#E9D5C3', category: 'moda',
    note: 'Fotos altas, mucho aire y productos presentados como colección.',
    tagline: 'Accesorios que cambian el día', description: 'Piezas en series cortas, hechas para durar.',
    about: 'Diseñamos pocas piezas y las hacemos bien: piel curtida, palma tejida a mano y herrajes que no se despintan.', schedule: 'Lunes a sábado, 10 a 19 h',
    rows: [
      ['Bolsa Siena', 'Bolsas', 1490, 'moda1', 'Piel en tono ladrillo, asa rígida y broche dorado. Le cabe lo de todos los días.', { badge: 'nuevo' }],
      ['Sombrero Costa', 'Sombreros', 780, 'moda3', 'Palma tejida con ala ancha y cinta negra.', SIZE('CH', 'M', 'G')],
      ['Lentes Ámbar', 'Lentes', 690, 'moda4', 'Armazón redondo de acetato color carey.'],
      ['Bolsa Bosque', 'Bolsas', 1490, 'moda2', 'La misma silueta de la Siena, en verde profundo.', { compareAtPrice: 1790 }],
    ],
  }),
  demo({
    key: 'comida', label: 'Comida y repostería', store: 'Miga Dulce', engine: 'food', color: '#C2456B', bg: '#FFD3DC', category: 'alimentos',
    note: 'El antojo primero: foto grande, precio y botón para agregar.',
    tagline: 'Postres para hoy mismo', description: 'Horneamos cada mañana. Pide antes de las 5 y pasa por él.',
    about: 'Empezamos en la cocina de la casa y seguimos horneando igual: mantequilla de verdad y poquita azúcar.', schedule: 'Martes a domingo, 9 a 20 h',
    rows: [
      ['Caja de 3 donas', 'Donas', 95, 'comida1', 'Fresa, chocolate y vainilla. Hechas en la mañana.', { badge: 'mas_vendido' }],
      ['Pastel de fresas', 'Pasteles', 480, 'comida2', 'Pan de vainilla, chocolate amargo y fresas. Para 10 personas.', { options: [{ name: 'Tamaño', values: ['10 personas', '20 personas'] }] }],
      ['Macarrones, 5 piezas', 'Galletas', 120, 'comida3', 'Frambuesa, pistache, limón y lavanda.'],
      ['Cupcake de cereza', 'Pasteles', 48, 'comida4', 'Betún de queso crema y una cereza arriba.'],
      ['Cupcake de chocolate', 'Pasteles', 48, 'comida5', 'Doble chocolate, para quien no se anda con rodeos.'],
    ],
  }),
  demo({
    key: 'tecnologia', label: 'Tecnología', store: 'Onda Norte', engine: 'business', color: '#1D4ED8', bg: '#CBD8E8', category: 'tecnologia',
    note: 'Fichas claras con marca, modelo y precio para comparar rápido.',
    tagline: 'Audio y gadgets con garantía', description: 'Te ayudamos a escoger y te lo entregamos configurado.',
    about: 'Probamos cada equipo antes de venderlo. Si algo falla, lo resolvemos contigo por WhatsApp.', schedule: 'Lunes a viernes, 10 a 18 h',
    rows: [
      ['Audífonos Estudio', 'Audio', 1890, 'tecno1', 'Cancelación de ruido y 30 horas de batería.', { brand: 'Onda', model: 'E-30' }],
      ['Reloj Pulso', 'Relojes', 2350, 'tecno4', 'Pasos, pulso y notificaciones. Correa intercambiable.', { brand: 'Onda', model: 'P2' }],
      ['Bocina Sala', 'Audio', 1290, 'tecno3', 'Sonido lleno para cuartos medianos. Se conecta por Bluetooth.', { brand: 'Onda', model: 'S1' }],
      ['Audífonos Nube', 'Audio', 1990, 'tecno2', 'Los Estudio en blanco, con almohadillas más suaves.', { brand: 'Onda', model: 'E-30B' }],
      ['Lámpara Luna', 'Casa', 990, 'modern2', 'Luz cálida regulable desde el celular.', { brand: 'Lumbre', model: 'L-1' }],
      ['Lámpara Hongo', 'Casa', 1190, 'modern1', 'Metal esmaltado y foco LED incluido.', { brand: 'Lumbre', model: 'H-2' }],
    ],
  }),
  demo({
    key: 'belleza', label: 'Belleza', store: 'Flor de Sal', engine: 'fashion', color: '#C9A66B', bg: '#10201C', dark: true, category: 'belleza', preset: 'luxury',
    note: 'Oscura y pausada: una pieza a la vez, como en un mostrador de perfumería.',
    tagline: 'Rituales pequeños, piel contenta', description: 'Cosmética y aromas en lotes pequeños.',
    about: 'Formulamos con aceites prensados en frío y envasamos en vidrio. Menos productos, mejor hechos.', schedule: 'Lunes a sábado, 11 a 19 h',
    rows: [
      ['Extracto Ámbar', 'Aromas', 1250, 'luxury1', 'Bergamota, jazmín y un fondo cálido de ámbar.'],
      ['Serum de rostro', 'Rostro', 620, 'belleza1', 'Ligero, para usar de día antes del bloqueador.'],
      ['Trío de labiales', 'Maquillaje', 540, 'belleza3', 'Rojo, rosa y terracota en acabado satinado.'],
      ['Extracto Rosa', 'Aromas', 1250, 'luxury2', 'Rosa fresca con pimienta y madera.'],
      ['Aceite de noche', 'Rostro', 680, 'belleza2', 'Jojoba y romero para dormir y despertar mejor.'],
      ['Extracto Cedro', 'Aromas', 1250, 'luxury3', 'Cedro, salvia y un toque cítrico.'],
    ],
  }),
  demo({
    key: 'emprende', label: 'Emprendimientos', store: 'Púas', engine: 'fashion', color: '#5B3FB5', bg: '#D9CDF7', category: 'regalos', preset: 'creative',
    note: 'Collage de colores para marcas con personalidad.',
    tagline: 'Plantas con actitud', description: 'Cactus, macetas pintadas y regalos que sí se usan.',
    about: 'Pintamos cada maceta a mano, por eso no hay dos iguales. Los cactus vienen de vivero, no del monte.', schedule: 'Miércoles a domingo, 11 a 18 h',
    rows: [
      ['Órgano', 'Cactus', 420, 'creative1', 'Crece alto y pide poca agua. Maceta amarilla incluida.'],
      ['Biznaga', 'Cactus', 360, 'creative2', 'Redondita y con flor en primavera.'],
      ['Lengua de suegra', 'Plantas', 380, 'creative3', 'Aguanta sombra, descuidos y mudanzas.', { badge: 'mas_vendido' }],
      ['Nopalito', 'Cactus', 340, 'creative4', 'El clásico, en maceta turquesa.'],
      ['Vela Barro', 'Regalos', 260, 'minimal3', 'Cera de soya con aroma a tierra mojada.'],
      ['Jarrón Duna', 'Regalos', 590, 'editorial1', 'Cerámica torneada, para flores secas.'],
    ],
  }),
];

export const findDemo = (key: string) => DEMOS.find((d) => d.key === key);
