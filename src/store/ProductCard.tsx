import { Link } from 'react-router-dom';
import { CardKind, Product, PRODUCT_BADGE_LABELS } from '../types';
import { StoreEngine } from '../config/storeTemplates';
import { PHOTO_CLASS } from '../config/studio';
import { useStore } from './StoreContext';
import { Icon, Photo, Price, accentStyle, discountPercent, isSoldOut, onSale, productImages } from './ui';

export function tagFor(product: Product, engine: StoreEngine): string | null {
  if (isSoldOut(product)) return 'Agotado';
  if (onSale(product)) return `-${discountPercent(product)}%`;
  return engine.showBadges && product.badge ? PRODUCT_BADGE_LABELS[product.badge] : null;
}

export function useProduct(product: Product) {
  const { base, engine } = useStore();
  return {
    to: `${base}/producto/${product.id}`,
    tag: tagFor(product, engine),
    soldOut: isSoldOut(product),
    detail: engine.showBrandModel ? [product.brand, product.model].filter(Boolean).join(' ') : '',
  };
}

export function Tag({ product, className = '' }: { product: Product; className?: string }) {
  const { tag, soldOut } = useProduct(product);
  if (!tag) return null;
  return (
    <span
      className={`px-2.5 py-1 text-xs font-semibold st-radius-sm ${className}`}
      style={onSale(product) && !soldOut ? accentStyle : { backgroundColor: '#fff', color: '#16171B' }}
    >
      {tag}
    </span>
  );
}

export function Heart({ product, className = 'absolute top-1.5 right-1.5' }: { product: Product; className?: string }) {
  const { isFavorite, onFavorite } = useStore();
  const on = isFavorite(product.id);
  return (
    <button
      onClick={() => onFavorite(product.id)}
      aria-label={on ? `Quitar ${product.name} de favoritos` : `Guardar ${product.name} en favoritos`}
      aria-pressed={on}
      className={`z-10 w-11 h-11 flex items-center justify-center text-[#16171B] ${className}`}
    >
      <span className="w-8 h-8 rounded-full bg-white/90 flex items-center justify-center">
        <Icon name="heart" size={17} filled={on} />
      </span>
    </button>
  );
}

/** Botón redondo para agregar sin salir de la lista. */
export function QuickAdd({ product, className = '' }: { product: Product; className?: string }) {
  const { onAdd } = useStore();
  if (isSoldOut(product)) return null;
  return (
    <button
      onClick={() => onAdd(product)}
      aria-label={`Agregar ${product.name}`}
      className={`shrink-0 w-11 h-11 flex items-center justify-center ${className}`}
      style={{ ...accentStyle, borderRadius: 'var(--radius)' }}
    >
      <Icon name="plus" size={19} />
    </button>
  );
}

export function AddButton({ product, className = '', solid }: { product: Product; className?: string; solid?: boolean }) {
  const { engine, onAdd } = useStore();
  const soldOut = isSoldOut(product);
  return (
    <button
      onClick={() => onAdd(product)}
      disabled={soldOut}
      className={`st-button ${solid ? '' : 'st-button-outline'} px-4 py-2.5 text-sm disabled:opacity-40 ${className}`}
      style={solid ? accentStyle : undefined}
    >
      {soldOut ? 'Agotado' : product.options?.length ? 'Elegir opciones' : engine.addButtonLabel}
    </button>
  );
}

/** Foto con enlace; al pasar el cursor muestra la segunda foto. */
export function CardPhoto({ product, ratio, width = 700, className = '' }: { product: Product; ratio?: string; width?: number; className?: string }) {
  const { recipe } = useStore();
  const { to, soldOut } = useProduct(product);
  const [first, second] = productImages(product);
  return (
    <Link
      to={to}
      tabIndex={-1}
      aria-hidden
      className={`relative block overflow-hidden st-surface ${ratio ?? PHOTO_CLASS[recipe.style.photo]} ${soldOut ? 'opacity-60' : ''} ${className}`}
    >
      <Photo src={first} name={product.name} width={width} />
      {second && (
        <span className="absolute inset-0 opacity-0 lg:group-hover:opacity-100 transition-opacity duration-300 motion-reduce:transition-none">
          <Photo src={second} name="" width={width} />
        </span>
      )}
    </Link>
  );
}

function Name({ product, className = '' }: { product: Product; className?: string }) {
  const { to } = useProduct(product);
  return (
    <h3 className={className}>
      <Link to={to} className="st-link">
        {product.name}
      </Link>
    </h3>
  );
}

interface CardProps {
  product: Product;
  kind?: CardKind;
  ratio?: string;
}

/** Tarjeta de producto. Cada tipo es una composición distinta, no un cambio de color. */
export default function ProductCard({ product, kind, ratio }: CardProps) {
  const { recipe } = useStore();
  const Card = { limpia: Clean, boutique: Boutique, platillo: Dish, ficha: Spec, sobrepuesta: Overlay, marco: Framed }[kind || recipe.card];
  return <Card product={product} ratio={ratio} />;
}

function Clean({ product, ratio }: CardProps) {
  const { detail } = useProduct(product);
  return (
    <article className="group relative flex flex-col">
      <CardPhoto product={product} ratio={ratio} className="st-card" />
      <Tag product={product} className="absolute top-3 left-3" />
      <Heart product={product} />
      <div className="pt-4 flex-1 flex flex-col">
        <Name product={product} className="st-body text-[15px] font-medium leading-snug" />
        {detail && <p className="text-sm st-muted mt-0.5">{detail}</p>}
        <Price product={product} className="mt-1.5 text-[15px]" />
        <AddButton product={product} className="mt-4 w-full" />
      </div>
    </article>
  );
}

/** Moda: la foto habla; nombre y precio en una línea, sin botones a la vista. */
function Boutique({ product, ratio }: CardProps) {
  return (
    <article className="group relative">
      <div className="relative">
        <CardPhoto product={product} ratio={ratio} width={900} className="st-card" />
        <Tag product={product} className="absolute top-3 left-3" />
        <Heart product={product} />
        <QuickAdd product={product} className="absolute bottom-3 right-3" />
      </div>
      <div className="pt-4 flex flex-col sm:flex-row sm:justify-between sm:items-baseline gap-x-4 gap-y-0.5">
        <Name product={product} className="st-body text-base leading-snug" />
        <Price product={product} className="shrink-0 text-base" />
      </div>
    </article>
  );
}

/** Comida: foto ancha, qué lleva, precio grande y agregar a un toque. */
function Dish({ product, ratio }: CardProps) {
  return (
    <article className="group relative flex flex-col">
      <div className="relative">
        <CardPhoto product={product} ratio={ratio} width={800} className="st-card" />
        <Tag product={product} className="absolute top-3 left-3" />
        <Heart product={product} />
      </div>
      <div className="pt-3.5 flex-1 flex flex-col">
        <Name product={product} className="st-h3" />
        {product.description && <p className="hidden sm:block text-sm st-muted mt-1 line-clamp-2">{product.description}</p>}
        <div className="mt-auto pt-3 flex items-center justify-between gap-2">
          <Price product={product} className="text-lg lg:text-2xl [&>span:first-child]:font-bold" />
          <QuickAdd product={product} />
        </div>
      </div>
    </article>
  );
}

/** Empresa: ficha con marca, modelo y descripción completa. */
function Spec({ product, ratio }: CardProps) {
  const { detail, soldOut } = useProduct(product);
  const { onAdd, engine } = useStore();
  return (
    <article className="group relative flex flex-col st-card overflow-hidden st-bg">
      <CardPhoto product={product} ratio={ratio} width={800} />
      <Tag product={product} className="absolute top-3 left-3 border st-line" />
      <Heart product={product} />
      <div className="p-4 lg:p-6 flex-1 border-t st-line">
        {detail && <p className="text-sm st-muted mb-1">{detail}</p>}
        <Name product={product} className="st-h3" />
        {product.description && <p className="text-sm st-muted mt-2 line-clamp-3">{product.description}</p>}
      </div>
      <div className="flex flex-wrap items-stretch border-t st-line">
        <Price product={product} className="flex-1 px-4 lg:px-6 py-3.5" />
        <button
          onClick={() => onAdd(product)}
          disabled={soldOut}
          className="grow sm:grow-0 px-5 py-3.5 text-sm font-semibold disabled:opacity-50"
          style={accentStyle}
        >
          {soldOut ? 'Agotado' : product.options?.length ? 'Elegir' : engine.addButtonLabel}
        </button>
      </div>
    </article>
  );
}

/** El texto vive dentro de la foto. */
function Overlay({ product, ratio }: CardProps) {
  const [image] = productImages(product);
  return (
    <article className="group relative st-card overflow-hidden h-full" style={{ backgroundColor: 'var(--ink)' }}>
      <CardPhoto product={product} ratio={ratio} width={900} className="h-full" />
      <div className={`absolute inset-0 pointer-events-none bg-gradient-to-t to-60% ${image ? 'from-black/80 to-transparent' : 'from-black/80 to-black/40'}`} />
      <Tag product={product} className="absolute top-3 left-3" />
      <Heart product={product} />
      <div className="absolute inset-x-0 bottom-0 p-3.5 lg:p-5 text-white [--muted:#ffffffb8]">
        <Name product={product} className="st-h3 max-lg:!text-base" />
        <div className="mt-1 min-h-11 flex items-center justify-between gap-2">
          <Price product={product} />
          <QuickAdd product={product} />
        </div>
      </div>
    </article>
  );
}

/** Marco grueso, precio en bloque y botón de lado a lado. */
function Framed({ product, ratio }: CardProps) {
  return (
    <article className="group relative flex flex-col st-corner overflow-hidden border-2" style={{ borderColor: 'var(--ink)' }}>
      <CardPhoto product={product} ratio={ratio} width={800} />
      <Tag product={product} className="absolute top-3 left-3" />
      <Heart product={product} />
      <div className="flex-1 p-3.5 lg:p-5 border-t-2" style={{ borderColor: 'var(--ink)' }}>
        <Name product={product} className="st-h3" />
        <Price product={product} className="mt-2 text-xl" />
      </div>
      <AddButton product={product} solid className="w-full !rounded-none py-4" />
    </article>
  );
}

/** Renglón de carta: nombre, puntos guía y precio; la foto acompaña si existe. */
export function MenuRow({ product }: { product: Product }) {
  const { to, tag } = useProduct(product);
  const [image] = productImages(product);
  return (
    <article className="flex gap-4 py-5">
      {image && (
        <Link to={to} tabIndex={-1} aria-hidden className="block shrink-0 w-20 h-20 lg:w-24 lg:h-24 overflow-hidden st-surface st-corner">
          <Photo src={image} name="" width={260} />
        </Link>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <h3 className="st-h3">
            <Link to={to} className="st-link">
              {product.name}
            </Link>
          </h3>
          <span aria-hidden className="flex-1 min-w-4 border-b border-dotted" style={{ borderColor: 'var(--muted)' }} />
          <Price product={product} className="shrink-0 !flex-nowrap" />
        </div>
        {product.description && <p className="text-sm lg:text-[15px] st-muted mt-1.5 line-clamp-2 max-w-prose">{product.description}</p>}
        {tag && (
          <p className="text-sm font-semibold mt-1.5" style={{ color: 'var(--accent-text)' }}>
            {tag}
          </p>
        )}
      </div>
      <QuickAdd product={product} className="self-center" />
    </article>
  );
}

/** Renglón ancho con todos los datos, para comparar rápido. */
export function DetailRow({ product }: { product: Product }) {
  const { to, detail } = useProduct(product);
  const [image] = productImages(product);
  return (
    <article className="grid grid-cols-[88px_1fr] lg:grid-cols-[150px_1.1fr_1.5fr_170px] gap-x-5 lg:gap-x-10 gap-y-3 items-start lg:items-center py-6 border-b st-line">
      <div className="relative">
        <Link to={to} tabIndex={-1} aria-hidden className="block aspect-square lg:aspect-[4/3] overflow-hidden st-surface st-corner">
          <Photo src={image} name={product.name} width={400} />
        </Link>
        <Heart product={product} className="absolute top-0 right-0" />
      </div>
      <div>
        {detail && <p className="text-sm st-muted mb-1">{detail}</p>}
        <h3 className="st-h3">
          <Link to={to} className="st-link">
            {product.name}
          </Link>
        </h3>
        <Tag product={product} className="inline-block mt-2 border st-line" />
      </div>
      <p className="col-span-2 lg:col-span-1 text-[15px] st-muted line-clamp-3">{product.description}</p>
      <div className="col-span-2 lg:col-span-1 flex lg:flex-col items-center lg:items-end justify-between gap-3">
        <Price product={product} className="text-lg" />
        <AddButton product={product} solid />
      </div>
    </article>
  );
}
