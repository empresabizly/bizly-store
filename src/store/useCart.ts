import { useState } from 'react';
import { addDoc, collection, doc, getDocs, increment, query, updateDoc, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Business, CartItem, Coupon, OrderItem, Product } from '../types';
import { openWhatsApp, waLink } from '../utils/whatsapp';
import type { CustomerData } from './CartDrawer';
import { isSoldOut, money } from './ui';

export function keyOf(i: { product: { id: string }; options?: Record<string, string> }) {
  return `${i.product.id}|${JSON.stringify(i.options || {})}`;
}

/** Carrito, cupón y envío del pedido. Independiente del diseño de la tienda. */
export function useCart(business: Business | null, slug: string, isPreview: boolean, isDemo = false) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [open, setOpen] = useState(false);
  const [customer, setCustomer] = useState<CustomerData>({ name: '', phone: '', notes: '' });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [sentUrl, setSentUrl] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState('');
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const cartKey = `bizly-carrito-${slug}`;

  /** El carrito guarda solo ids: precio y existencias se toman siempre de hoy. */
  function restore(list: Product[]) {
    try {
      const stored: { id: string; quantity: number; options?: Record<string, string> }[] = JSON.parse(
        localStorage.getItem(cartKey) || '[]'
      );
      setCart(
        stored.flatMap((s) => {
          const product = list.find((p) => p.id === s.id);
          if (!product || isSoldOut(product)) return [];
          const quantity = Math.max(1, Math.min(s.quantity, product.stock ?? s.quantity));
          return [{ product, quantity, options: s.options }];
        })
      );
    } catch {
      // Sin almacenamiento o dañado: se empieza con el carrito vacío.
    }
  }

  function update(next: CartItem[]) {
    setCart(next);
    if (isPreview) return;
    try {
      localStorage.setItem(
        cartKey,
        JSON.stringify(next.map((i) => ({ id: i.product.id, quantity: i.quantity, options: i.options })))
      );
    } catch {
      // Sin almacenamiento, el carrito dura mientras la página esté abierta.
    }
  }

  function add(p: Product, quantity = 1, options: Record<string, string> = {}) {
    if (isSoldOut(p)) return;
    const item: CartItem = { product: p, quantity, options };
    const key = keyOf(item);
    const max = p.stock ?? Infinity;
    const existing = cart.find((i) => keyOf(i) === key);
    update(
      existing
        ? cart.map((i) => (keyOf(i) === key ? { ...i, quantity: Math.min(max, i.quantity + quantity) } : i))
        : [...cart, { ...item, quantity: Math.min(max, quantity) }]
    );
    setSentUrl('');
    setError('');
    setOpen(true);
  }

  const subtotal = cart.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const couponShort = !!coupon?.minOrderAmount && subtotal < coupon.minOrderAmount;
  const discount =
    !coupon || couponShort
      ? 0
      : coupon.type === 'percentage'
      ? Math.min(subtotal, Math.round((subtotal * coupon.value) / 100))
      : Math.min(coupon.value, subtotal);
  const total = subtotal - discount;

  async function applyCoupon() {
    if (!business || !couponInput.trim()) return;
    if (isDemo) {
      setCouponError('En esta tienda de ejemplo no hay cupones.');
      return;
    }
    setCouponError('');
    setCheckingCoupon(true);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'coupons'),
          where('businessId', '==', business.id),
          where('code', '==', couponInput.trim().toUpperCase())
        )
      );
      const found = snap.empty ? null : (snap.docs[0].data() as Coupon);
      if (!found) setCouponError('Ese código no existe.');
      else if (!found.active) setCouponError('Este cupón ya no está activo.');
      else if (found.expiresAt && found.expiresAt < Date.now()) setCouponError('Este cupón ya expiró.');
      else if (found.usageLimit !== undefined && found.usageCount >= found.usageLimit)
        setCouponError('Este cupón ya alcanzó su límite de usos.');
      else if (found.minOrderAmount && subtotal < found.minOrderAmount)
        setCouponError(`Este cupón pide una compra mínima de ${money(found.minOrderAmount)} MXN.`);
      else {
        setCoupon(found);
        setCouponInput('');
      }
    } catch {
      setCouponError('No se pudo revisar el cupón. Intenta de nuevo.');
    }
    setCheckingCoupon(false);
  }

  async function send() {
    if (!business || cart.length === 0) return;
    if (isPreview) {
      setError('Esta es la vista previa: aquí no se mandan pedidos.');
      return;
    }
    if (isDemo) {
      setError('Es una tienda de ejemplo: aquí termina el recorrido. En la tuya, este pedido te llegaría por WhatsApp.');
      return;
    }
    if (!customer.name.trim()) {
      setError('Escribe tu nombre para hacer el pedido.');
      return;
    }
    setError('');
    setSending(true);

    const nameOf = (i: CartItem) => {
      const options = Object.values(i.options || {}).join(', ');
      return options ? `${i.product.name} (${options})` : i.product.name;
    };
    const items: OrderItem[] = cart.map((i) => ({
      productId: i.product.id,
      name: nameOf(i),
      price: i.product.price,
      quantity: i.quantity,
    }));
    const phone = customer.phone.trim();
    const notes = customer.notes.trim();

    try {
      await addDoc(collection(db, 'orders'), {
        businessId: business.id,
        items,
        total,
        customerName: customer.name.trim(),
        customerPhone: phone || null,
        status: 'nuevo',
        createdAt: Date.now(),
        ...(notes ? { notes } : {}),
        ...(coupon && discount > 0 ? { couponCode: coupon.code, discountAmount: discount } : {}),
      });
      if (coupon && discount > 0) {
        await updateDoc(doc(db, 'coupons', coupon.id), { usageCount: increment(1) }).catch(() => {});
      }
    } catch {
      // Si falla el guardado, el pedido igual se manda por WhatsApp.
    }

    const message = [
      `Hola, soy ${customer.name.trim()}. Quiero hacer este pedido en ${business.name}:`,
      '',
      ...cart.map((i) => `- ${nameOf(i)} x${i.quantity}: ${money(i.product.price * i.quantity)}`),
      '',
      ...(discount > 0 ? [`Subtotal: ${money(subtotal)}`, `Cupón ${coupon!.code}: -${money(discount)}`] : []),
      `Total: ${money(total)} MXN`,
      ...(phone ? ['', `Mi teléfono: ${phone}`] : []),
      ...(notes ? ['', `Entrega: ${notes}`] : []),
    ].join('\n');
    setSentUrl(waLink(business.whatsapp, message));
    update([]);
    setCoupon(null);
    setSending(false);
    openWhatsApp(business.whatsapp, message);
  }

  return {
    restore,
    add,
    open,
    setOpen,
    count: cart.reduce((n, i) => n + i.quantity, 0),
    /** Lo que espera CartDrawer. */
    drawer: {
      cart,
      keyOf,
      onQuantity: (key: string, quantity: number) => update(cart.map((i) => (keyOf(i) === key ? { ...i, quantity } : i))),
      onRemove: (key: string) => update(cart.filter((i) => keyOf(i) !== key)),
      subtotal,
      discount,
      total,
      coupon,
      couponInput,
      onCouponInput: setCouponInput,
      onApplyCoupon: applyCoupon,
      onRemoveCoupon: () => setCoupon(null),
      couponError: couponShort ? `Tu cupón pide una compra mínima de ${money(coupon!.minOrderAmount!)} MXN.` : couponError,
      checkingCoupon,
      customer,
      onCustomer: setCustomer,
      onSend: send,
      sending,
      error,
      sentUrl,
    },
  };
}
