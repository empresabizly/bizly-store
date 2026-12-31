/**
 * Consejos del panel. Salen solo de lo que la tienda tiene o le falta de verdad:
 * nada de promesas ni cifras inventadas. El primer producto y el logo los pide SetupSteps. Se muestran los primeros que apliquen.
 */
import { getPlanFeatures } from '../config/plans';
import { Business, Order, Product } from '../types';

export interface Tip {
  id: string;
  title: string;
  text: string;
  action: string;
  to: string;
}

const DAY = 86400000;
const some = (list: Product[]) => list.slice(0, 2).map((p) => p.name).join(' y ') + (list.length > 2 ? ` y ${list.length - 2} más` : '');

export function tipsFor(business: Business, products: Product[], orders: Order[], now = Date.now()): Tip[] {
  const tips: Tip[] = [];
  const add = (when: boolean, id: string, title: string, text: string, action: string, to: string) => when && tips.push({ id, title, text, action, to });
  const edit = (list: Product[]) => (list.length === 1 ? `/dashboard/productos/${list[0].id}` : '/dashboard/productos');
  const waiting = orders.filter((o) => o.status === 'nuevo' && now - o.createdAt > DAY);
  const noPhoto = products.filter((p) => !p.imageUrl);
  const soldOut = products.filter((p) => !p.available || (p.stock !== undefined && p.stock <= 0));
  const noText = products.filter((p) => !p.description?.trim());
  const max = getPlanFeatures(business).maxProducts;
  const categories = new Set(products.map((p) => p.category).filter(Boolean));
  const lastOrder = Math.max(0, ...orders.map((o) => o.createdAt));

  add(waiting.length > 0, 'pedidos', waiting.length === 1 ? 'Tienes un pedido sin contestar' : `Tienes ${waiting.length} pedidos sin contestar`, 'Llevan más de un día como nuevos. Escríbeles y cambia su estado.', 'Ver pedidos', '/dashboard/pedidos');
  add(noPhoto.length > 0, 'fotos', 'Hay productos sin foto', `${some(noPhoto)} se ${noPhoto.length === 1 ? 've' : 'ven'} como un hueco en tu tienda.`, 'Agregar foto', edit(noPhoto));
  add(products.length > 0 && products.length < 6 && products.length < max, 'variedad', 'Tu tienda ya está publicada', `Tiene ${products.length} ${products.length === 1 ? 'producto' : 'productos'}. Agrega más para ofrecer mayor variedad a tus clientes.`, 'Subir otro', '/dashboard/productos/nuevo');
  add(noText.length > 0 && !noPhoto.length, 'textos', 'Escribe lo que siempre te preguntan', `${some(noText)} no ${noText.length === 1 ? 'tiene' : 'tienen'} descripción. Pon medidas, material o tiempo de entrega.`, 'Agregar descripción', edit(noText));
  add(products.length >= 6 && categories.size < 2, 'categorias', 'Separa tu catálogo en categorías', `Con ${products.length} productos juntos cuesta encontrar algo.`, 'Crear categorías', '/dashboard/categorias');
  add(soldOut.length > 0 && soldOut.length < products.length, 'agotados', soldOut.length === 1 ? 'Tienes un producto agotado' : `Tienes ${soldOut.length} productos agotados`, `${some(soldOut)}. Si ya hay, vuelve a activarlo.`, 'Revisar', '/dashboard/productos');
  add(products.length >= max, 'lleno', `Llegaste a tus ${max} productos`, 'Para agregar más, cambia uno que no se mueva o sube de plan.', 'Ver planes', '/dashboard/plan');
  add(products.length >= 3 && !orders.length, 'compartir', 'Toca que la gente la vea', 'Pon tu enlace en la descripción de tu WhatsApp y de tu Instagram.', 'Copiar mi enlace', '/dashboard/enlace');
  add(!!lastOrder && now - lastOrder > 14 * DAY, 'reactivar', 'Van dos semanas sin pedidos', 'Crea un cupón que dure pocos días y mándaselo a quien ya te compró.', 'Crear cupón', '/dashboard/cupones');
  return tips;
}
