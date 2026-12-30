import { Link } from 'react-router-dom';
import { Product, PRODUCT_BADGE_LABELS } from '../types';
import { StoreEngine } from '../config/storeTemplates';
import { Icon, Photo, Price, accentStyle, discountPercent, isSoldOut, onSale, productImages } from './ui';

export interface CardProps {
  product: Product;
  to: string;
  engine: StoreEngine;
  photoClass: string;
  radiusClass: string;
  centered: boolean;
  favorite: boolean;
  onFavorite: () => void;
  /** Agrega directo; si el producto tiene tallas o colores, abre su página. */
  onAdd: () => void;
}

export function tagFor(product: Product, engine: StoreEngine): string | null {
  if (isSoldOut(product)) return 'Agotado';
  if (onSale(product)) return `-${discountPercent(product)}%`;
  return engine.showBadges && product.badge ? PRODUCT_BADGE_LABELS[product.badge] : null;
}

/** Tarjeta de producto: la foto manda; al pasar el cursor muestra la segunda foto. */
export default function ProductCard({ product, to, engine, photoClass, radiusClass, centered, favorite, onFavorite, onAdd }: CardProps) {
  const [first, second] = productImages(product);
  const tag = tagFor(product, engine);
  const soldOut = isSoldOut(product);
  const detail = engine.showBrandModel ? [product.brand, product.model].filter(Boolean).join(' ') : '';

  return (
    <article className="group relative flex flex-col">
      <div className={`relative overflow-hidden st-surface ${photoClass} ${radiusClass}`}>
        <Link to={to} tabIndex={-1} aria-hidden className={`block w-full h-full ${soldOut ? 'opacity-60' : ''}`}>
          <Photo src={first} name={product.name} width={700} />
          {second && (
            <span className="absolute inset-0 opacity-0 lg:group-hover:opacity-100 transition-opacity duration-300 motion-reduce:transition-none">
              <Photo src={second} name="" width={700} />
            </span>
          )}
        </Link>
        {tag && (
          <span
            className="absolute top-3 left-3 px-2.5 py-1 text-xs font-semibold st-radius-sm"
            style={onSale(product) && !soldOut ? accentStyle : { backgroundColor: '#fff', color: '#16171B' }}
          >
            {tag}
          </span>
        )}
        <button
          onClick={onFavorite}
          aria-label={favorite ? `Quitar ${product.name} de favoritos` : `Guardar ${product.name} en favoritos`}
          aria-pressed={favorite}
          className="absolute top-1.5 right-1.5 w-11 h-11 flex items-center justify-center text-[#16171B]"
        >
          <span className="w-8 h-8 rounded-full bg-white/90 flex items-center justify-center">
            <Icon name="heart" size={17} filled={favorite} />
          </span>
        </button>
      </div>

      <div className={`pt-4 flex-1 flex flex-col ${centered ? 'text-center items-center' : ''}`}>
        <h3 className="st-body text-[15px] font-medium leading-snug">
          <Link to={to} className="st-link">
            {product.name}
          </Link>
        </h3>
        {detail && <p className="text-sm st-muted mt-0.5">{detail}</p>}
        <Price product={product} className="mt-1.5 text-[15px]" />
        <button
          onClick={onAdd}
          disabled={soldOut}
          className="st-button st-button-outline mt-4 w-full py-2.5 text-sm disabled:opacity-40"
        >
          {soldOut ? 'Agotado' : product.options?.length ? 'Elegir opciones' : engine.addButtonLabel}
        </button>
      </div>
    </article>
  );
}

/** Renglón de menú para restaurantes: se lee rápido y la foto acompaña. */
export function MenuRow({ product, to, engine, radiusClass, onAdd }: CardProps) {
  const soldOut = isSoldOut(product);
  const [image] = productImages(product);
  const tag = tagFor(product, engine);
  return (
    <article className="flex gap-4 py-5 border-b st-line">
      <div className="flex-1 min-w-0">
        {tag && (
          <p className="text-xs font-semibold mb-1" style={{ color: 'var(--accent-text)' }}>
            {tag}
          </p>
        )}
        <h3 className="st-body font-semibold leading-snug">
          <Link to={to} className="st-link">
            {product.name}
          </Link>
        </h3>
        {product.description && <p className="text-sm st-muted mt-1 line-clamp-2">{product.description}</p>}
        <Price product={product} className="mt-2" />
      </div>
      <div className={`relative shrink-0 ${image ? 'w-28 h-28' : 'w-11'}`}>
        {image && (
          <Link to={to} tabIndex={-1} aria-hidden className={`block w-full h-full overflow-hidden st-surface ${radiusClass}`}>
            <Photo src={image} name={product.name} width={300} />
          </Link>
        )}
        <button
          onClick={onAdd}
          disabled={soldOut}
          aria-label={`Agregar ${product.name}`}
          className="absolute bottom-1 right-1 w-10 h-10 rounded-full flex items-center justify-center shadow disabled:opacity-40"
          style={accentStyle}
        >
          <Icon name="plus" size={18} />
        </button>
      </div>
    </article>
  );
}
