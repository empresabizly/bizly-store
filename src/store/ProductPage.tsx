import { ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Product } from '../types';
import { waLink } from '../utils/whatsapp';
import { Icon, Photo, Price, QuantityPicker, accentStyle, discountPercent, isSoldOut, onSale, productImages } from './ui';
import { useStore } from './StoreContext';
import { categoryLink } from './StoreNav';

interface Props {
  product: Product;
  onAdd: (quantity: number, options: Record<string, string>) => void;
}

/** Página de producto. Moda muestra las fotos en columna; los demás, foto grande con miniaturas. */
export default function ProductPage({ product, onAdd }: Props) {
  const { business, base, engine, recipe, allLabel, isFavorite, onFavorite } = useStore();
  const favorite = isFavorite(product.id);
  const stacked = recipe.card === 'boutique';
  const images = productImages(product);
  const [current, setCurrent] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [missing, setMissing] = useState('');
  const soldOut = isSoldOut(product);

  useEffect(() => {
    setCurrent(0);
    setQuantity(1);
    setMissing('');
    // Si una opción solo tiene un valor, ya va elegida.
    setChosen(Object.fromEntries((product.options || []).filter((o) => o.values.length === 1).map((o) => [o.name, o.values[0]])));
  }, [product.id]);

  function add() {
    const pending = (product.options || []).find((o) => !chosen[o.name]);
    if (pending) {
      setMissing(pending.name);
      document.getElementById('opciones')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    onAdd(quantity, chosen);
  }

  const question = `Hola, tengo una pregunta sobre ${product.name}: ${window.location.origin}${base}/producto/${product.id}`;
  const detail = [product.brand, product.model].filter(Boolean).join(' ');

  return (
    <div className="st-wrap pt-6 lg:pt-10 pb-10">
      <nav aria-label="Ruta" className="text-sm st-muted flex flex-wrap gap-x-2 mb-6">
        <Link to={base || '/'} className="st-link">
          Inicio
        </Link>
        <span aria-hidden>/</span>
        <Link to={product.category ? categoryLink(base, product.category) : `${base}/?ver=todo`} className="st-link">
          {product.category || allLabel}
        </Link>
        <span aria-hidden>/</span>
        <span>{product.name}</span>
      </nav>

      <div className="grid lg:grid-cols-[1.25fr_1fr] gap-8 lg:gap-16 items-start">
        {stacked && images.length > 0 && (
          <div className="hidden lg:grid gap-4">
            {images.map((src, i) => (
              <div key={src} className="relative aspect-[4/5] overflow-hidden st-surface st-corner">
                <Photo src={src} name={i === 0 ? product.name : ''} width={1400} eager={i === 0} />
              </div>
            ))}
          </div>
        )}
        <div className={`lg:flex-row-reverse gap-4 ${stacked && images.length > 0 ? 'lg:hidden' : 'lg:flex'}`}>
          <div className="flex-1 aspect-square overflow-hidden st-surface relative st-corner">
            <Photo src={images[current]} name={product.name} width={1400} eager />
            {onSale(product) && !soldOut && (
              <span className="absolute top-4 left-4 px-3 py-1.5 text-sm font-semibold st-radius-sm" style={accentStyle}>
                -{discountPercent(product)}%
              </span>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex lg:flex-col gap-3 mt-3 lg:mt-0 overflow-x-auto no-scrollbar">
              {images.map((src, i) => (
                <button
                  key={src}
                  onClick={() => setCurrent(i)}
                  aria-label={`Ver foto ${i + 1}`}
                  aria-current={i === current}
                  className={`w-20 h-20 shrink-0 overflow-hidden st-surface st-radius-sm border-2 ${i === current ? '' : 'opacity-70'}`}
                  style={{ borderColor: i === current ? 'var(--ink)' : 'transparent' }}
                >
                  <Photo src={src} name="" width={200} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-28">
          {detail && <p className="text-sm st-muted mb-2">{detail}</p>}
          <h1 className="st-h2">{product.name}</h1>
          <p className="mt-4 text-2xl">
            <Price product={product} />
            <span className="text-sm st-muted ml-2">MXN</span>
          </p>

          <div id="opciones" className="mt-8 space-y-6">
            {(product.options || []).map((o) => (
              <fieldset key={o.name}>
                <legend className="text-sm font-medium mb-2.5">
                  {o.name}
                  {chosen[o.name] && <span className="st-muted font-normal">: {chosen[o.name]}</span>}
                </legend>
                <div className="flex flex-wrap gap-2">
                  {o.values.map((v) => {
                    const selected = chosen[o.name] === v;
                    return (
                      <button
                        key={v}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          setChosen({ ...chosen, [o.name]: v });
                          setMissing('');
                        }}
                        className="min-w-12 h-12 px-4 border text-sm font-medium st-radius"
                        style={
                          selected
                            ? { backgroundColor: 'var(--ink)', color: 'var(--store-bg)', borderColor: 'var(--ink)' }
                            : { borderColor: 'var(--line)' }
                        }
                      >
                        {v}
                      </button>
                    );
                  })}
                </div>
                {missing === o.name && (
                  <p role="alert" className="text-sm mt-2 font-medium" style={{ color: 'var(--accent-text)' }}>
                    Elige {o.name.toLowerCase()} para continuar.
                  </p>
                )}
              </fieldset>
            ))}
          </div>

          <div className="mt-8 flex gap-3">
            {!soldOut && <QuantityPicker value={quantity} onChange={setQuantity} max={product.stock} />}
            <button onClick={add} disabled={soldOut} className="st-button flex-1 h-[46px] disabled:opacity-50" style={accentStyle}>
              {soldOut ? 'Agotado' : engine.addButtonLabel === 'Agregar' ? 'Agregar al carrito' : engine.addButtonLabel}
            </button>
            <button
              onClick={() => onFavorite(product.id)}
              aria-label={favorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
              aria-pressed={favorite}
              className="w-[46px] h-[46px] shrink-0 border st-line st-radius flex items-center justify-center"
            >
              <Icon name="heart" filled={favorite} />
            </button>
          </div>
          <a
            href={waLink(business.whatsapp, question)}
            target="_blank"
            rel="noreferrer"
            className="st-button st-button-outline w-full py-3 mt-3"
          >
            <Icon name="chat" size={18} />
            Preguntar por WhatsApp
          </a>
          {product.stock !== undefined && product.stock > 0 && product.stock <= 5 && (
            <p className="text-sm mt-4">{product.stock === 1 ? 'Queda 1 pieza.' : `Quedan ${product.stock} piezas.`}</p>
          )}

          <div className="mt-8 border-t st-line">
            {product.description && (
              <Fold title="Descripción" open>
                {product.description}
              </Fold>
            )}
            {business.deliveryInfo && <Fold title="Entrega">{business.deliveryInfo}</Fold>}
            <Fold title="Cómo comprar">
              Agrega lo que quieras al carrito y envía tu pedido por WhatsApp. {business.name} te confirma el pago y la entrega.
            </Fold>
          </div>
        </div>
      </div>
    </div>
  );
}

function Fold({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group border-b st-line">
      <summary className="list-none cursor-pointer py-4 flex items-center justify-between font-medium">
        {title}
        <span className="transition-transform group-open:rotate-180 motion-reduce:transition-none">
          <Icon name="down" size={18} />
        </span>
      </summary>
      <div className="pb-5 text-[15px] leading-relaxed st-muted whitespace-pre-line">{children}</div>
    </details>
  );
}
