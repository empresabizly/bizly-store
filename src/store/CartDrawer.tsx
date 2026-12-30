import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CartItem, Coupon } from '../types';
import { Icon, Photo, QuantityPicker, accentStyle, money, productImages } from './ui';

export interface CustomerData {
  name: string;
  phone: string;
  notes: string;
}

interface Props {
  base: string;
  cart: CartItem[];
  keyOf: (i: CartItem) => string;
  onQuantity: (key: string, quantity: number) => void;
  onRemove: (key: string) => void;
  onClose: () => void;
  subtotal: number;
  discount: number;
  total: number;
  coupon: Coupon | null;
  couponInput: string;
  onCouponInput: (v: string) => void;
  onApplyCoupon: () => void;
  onRemoveCoupon: () => void;
  couponError: string;
  checkingCoupon: boolean;
  customer: CustomerData;
  onCustomer: (c: CustomerData) => void;
  onSend: () => void;
  sending: boolean;
  error: string;
  sentUrl: string;
}

const input = 'st-input w-full px-4 py-3 text-[15px] border st-line st-radius';

export default function CartDrawer(p: Props) {
  const { onClose } = p;
  useEffect(() => {
    const close = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', close);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', close);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label="Tu carrito" className="st-bg relative w-full max-w-md h-dvh flex flex-col">
        <div className="flex items-center justify-between pl-6 pr-3 h-16 border-b st-line shrink-0">
          <h2 className="text-xl font-bold">Tu carrito</h2>
          <button autoFocus onClick={onClose} aria-label="Cerrar carrito" className="w-11 h-11 flex items-center justify-center">
            <Icon name="close" />
          </button>
        </div>

        {p.sentUrl ? (
          <div className="flex-1 flex flex-col justify-center px-8 text-center">
            <h3 className="text-2xl font-bold">Tu pedido está listo en WhatsApp</h3>
            <p className="mt-3 st-muted">Solo falta que toques enviar en el chat para que el negocio lo reciba.</p>
            <a href={p.sentUrl} target="_blank" rel="noreferrer" className="st-button py-3.5 mt-8" style={accentStyle}>
              Abrir WhatsApp otra vez
            </a>
            <button onClick={onClose} className="mt-4 text-[15px] underline underline-offset-4">
              Seguir comprando
            </button>
          </div>
        ) : p.cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
            <p className="text-lg font-medium">Tu carrito está vacío</p>
            <Link to={`${p.base}/?ver=todo`} onClick={onClose} className="st-button px-8 py-3.5 mt-6" style={accentStyle}>
              Ver productos
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6">
              {p.cart.map((i) => {
                const key = p.keyOf(i);
                const options = Object.values(i.options || {}).join(', ');
                return (
                  <div key={key} className="flex gap-4 py-5 border-b st-line">
                    <div className="w-20 h-24 shrink-0 overflow-hidden st-surface st-radius-sm">
                      <Photo src={productImages(i.product)[0]} name={i.product.name} width={200} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between gap-3">
                        <p className="font-medium leading-snug">{i.product.name}</p>
                        <p className="font-medium shrink-0">{money(i.product.price * i.quantity)}</p>
                      </div>
                      {options && <p className="text-sm st-muted mt-0.5">{options}</p>}
                      <div className="flex items-center justify-between mt-3">
                        <QuantityPicker value={i.quantity} onChange={(q) => p.onQuantity(key, q)} max={i.product.stock} />
                        <button onClick={() => p.onRemove(key)} className="text-sm st-muted underline underline-offset-4">
                          Quitar
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="py-6 space-y-3">
                <h3 className="font-semibold">Tus datos</h3>
                <input
                  aria-label="Tu nombre"
                  autoComplete="name"
                  placeholder="Tu nombre"
                  maxLength={100}
                  value={p.customer.name}
                  onChange={(e) => p.onCustomer({ ...p.customer, name: e.target.value })}
                  className={input}
                />
                <input
                  aria-label="Tu teléfono (opcional)"
                  type="tel"
                  autoComplete="tel"
                  placeholder="Tu teléfono (opcional)"
                  maxLength={20}
                  value={p.customer.phone}
                  onChange={(e) => p.onCustomer({ ...p.customer, phone: e.target.value })}
                  className={input}
                />
                <textarea
                  aria-label="Dirección o indicaciones (opcional)"
                  placeholder="Dirección o indicaciones (opcional)"
                  rows={2}
                  maxLength={400}
                  value={p.customer.notes}
                  onChange={(e) => p.onCustomer({ ...p.customer, notes: e.target.value })}
                  className={input}
                />
                {p.coupon ? (
                  <p className="flex justify-between text-sm pt-1">
                    <span>
                      Cupón <strong>{p.coupon.code}</strong> aplicado
                    </span>
                    <button onClick={p.onRemoveCoupon} className="underline underline-offset-4">
                      Quitar
                    </button>
                  </p>
                ) : (
                  <div className="flex gap-2">
                    <input
                      aria-label="Código de descuento"
                      placeholder="Código de descuento"
                      value={p.couponInput}
                      onChange={(e) => p.onCouponInput(e.target.value)}
                      className={`${input} flex-1 min-w-0`}
                    />
                    <button
                      onClick={p.onApplyCoupon}
                      disabled={p.checkingCoupon || !p.couponInput.trim()}
                      className="st-button st-button-outline px-5 text-sm disabled:opacity-40"
                    >
                      Aplicar
                    </button>
                  </div>
                )}
                {p.couponError && (
                  <p role="alert" className="text-sm font-medium" style={{ color: 'var(--accent-text)' }}>
                    {p.couponError}
                  </p>
                )}
              </div>
            </div>

            <div className="border-t st-line px-6 py-5 shrink-0">
              {p.discount > 0 && (
                <div className="text-sm st-muted space-y-1 mb-2">
                  <p className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{money(p.subtotal)}</span>
                  </p>
                  <p className="flex justify-between">
                    <span>Descuento</span>
                    <span>-{money(p.discount)}</span>
                  </p>
                </div>
              )}
              <p className="flex justify-between text-lg font-semibold">
                <span>Total</span>
                <span>{money(p.total)} MXN</span>
              </p>
              {p.error && (
                <p role="alert" className="text-sm mt-2 font-medium" style={{ color: 'var(--accent-text)' }}>
                  {p.error}
                </p>
              )}
              <button onClick={p.onSend} disabled={p.sending} className="st-button w-full py-4 mt-4 disabled:opacity-60" style={accentStyle}>
                {p.sending ? 'Preparando tu pedido...' : 'Hacer pedido por WhatsApp'}
              </button>
              <p className="text-xs st-muted text-center mt-3">El pago y la entrega se acuerdan directo con el negocio.</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
