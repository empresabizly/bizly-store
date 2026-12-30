import { CSSProperties, ReactNode, useEffect, useRef, useState } from 'react';
import { Product } from '../types';

export function money(n: number): string {
  return `$${n.toLocaleString('es-MX', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
}

/** Pide a Cloudinary la foto ya ajustada al tamaño: carga rápido y gasta menos cuota gratis. */
export function sized(url: string, width: number): string {
  return url.includes('res.cloudinary.com') && url.includes('/upload/')
    ? url.replace('/upload/', `/upload/f_auto,q_auto,c_limit,w_${width}/`)
    : url;
}

export function productImages(p: Product): string[] {
  return [p.imageUrl, ...(p.images || []).map((i) => i.url)].filter((u): u is string => !!u);
}

export function isSoldOut(p: Product): boolean {
  return p.stock !== undefined && p.stock <= 0;
}

export function onSale(p: Product): boolean {
  return !!p.compareAtPrice && p.compareAtPrice > p.price;
}

export function discountPercent(p: Product): number {
  return onSale(p) ? Math.round((1 - p.price / p.compareAtPrice!) * 100) : 0;
}

export function Price({ product, className = '' }: { product: Product; className?: string }) {
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-x-2 ${className}`}>
      <span className="font-semibold">{money(product.price)}</span>
      {onSale(product) && (
        <s className="st-muted font-normal text-[0.85em]">
          <span className="sr-only">Antes </span>
          {money(product.compareAtPrice!)}
        </s>
      )}
    </span>
  );
}

/** Foto de producto. Sin foto, una inicial con la letra de la tienda en vez de "Sin imagen". */
export function Photo({ src, name, width, className = '', eager }: { src?: string; name: string; width: number; className?: string; eager?: boolean }) {
  return src ? (
    <img src={sized(src, width)} alt={name} loading={eager ? 'eager' : 'lazy'} className={`st-photo w-full h-full object-cover ${className}`} />
  ) : (
    <span aria-hidden className={`w-full h-full flex items-center justify-center font-heading text-6xl st-muted opacity-40 ${className}`}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

const PATHS: Record<string, ReactNode> = {
  menu: <path d="M3 7h18M3 12h18M3 17h18" />,
  close: <path d="M5 5l14 14M19 5L5 19" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l5 5" />
    </>
  ),
  bag: (
    <>
      <path d="M5 8h14l1 13H4z" />
      <path d="M8.5 10.5V7a3.5 3.5 0 017 0v3.5" />
    </>
  ),
  heart: <path d="M12 20.5S3.5 15.4 3.5 9.3A4.6 4.6 0 0112 6.8a4.6 4.6 0 018.5 2.5c0 6.1-8.5 11.2-8.5 11.2z" />,
  chat: <path d="M4 20l1.3-4A8 8 0 118.4 19z" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  back: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M9 5l7 7-7 7" />,
  pin: (
    <>
      <path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.3" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  down: <path d="M6 9l6 6 6-6" />,
};

export function Icon({ name, size = 22, filled }: { name: keyof typeof PATHS; size?: number; filled?: boolean }) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PATHS[name]}
    </svg>
  );
}

export const accentStyle: CSSProperties = { backgroundColor: 'var(--accent)', color: 'var(--accent-on)' };

export function QuantityPicker({ value, onChange, max }: { value: number; onChange: (n: number) => void; max?: number }) {
  const button = 'w-11 h-11 flex items-center justify-center disabled:opacity-30';
  return (
    <div className="inline-flex items-center border st-line st-radius">
      <button type="button" aria-label="Quitar uno" onClick={() => onChange(value - 1)} disabled={value <= 1} className={button}>
        <Icon name="minus" size={16} />
      </button>
      <span className="w-7 text-center text-sm tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        aria-label="Agregar uno"
        onClick={() => onChange(value + 1)}
        disabled={max !== undefined && value >= max}
        className={button}
      >
        <Icon name="plus" size={16} />
      </button>
    </div>
  );
}

/** Nombre de lado a lado: se mide con la letra real, porque cada tipografía ocupa distinto. */
export function FitText({ children, max = 300, className = '' }: { children: string; max?: number; className?: string }) {
  const box = useRef<HTMLParagraphElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState(48);
  useEffect(() => {
    if (!box.current) return;
    const fit = () => {
      if (!box.current || !text.current) return;
      const current = parseFloat(getComputedStyle(text.current).fontSize);
      const width = text.current.getBoundingClientRect().width;
      if (width > 0) setSize(Math.min(max, Math.floor((current * box.current.clientWidth * 0.94) / width)));
    };
    const observer = new ResizeObserver(fit);
    observer.observe(box.current);
    // La letra puede terminar de bajar después de la primera medida.
    if (text.current) observer.observe(text.current);
    return () => observer.disconnect();
  }, [children, max]);
  return (
    <p ref={box} aria-hidden className={`font-heading text-center whitespace-nowrap overflow-hidden ${className}`} style={{ fontWeight: 'var(--title-weight)' } as CSSProperties}>
      <span ref={text} className="inline-block" style={{ fontSize: size }}>
        {children}
      </span>
    </p>
  );
}
