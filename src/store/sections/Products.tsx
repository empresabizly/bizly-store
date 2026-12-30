import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Product, StudioSection } from '../../types';
import { PHOTO_CLASS } from '../../config/studio';
import ProductCard, { AddButton, DetailRow, Heart, MenuRow, Tag, useProduct } from '../ProductCard';
import { hiddenReason, pickProducts, useStore } from '../StoreContext';
import { Icon, Photo, Price, productImages } from '../ui';
import { Head, Missing, Shell } from './Shell';

export default function Products({ s }: { s: StudioSection }) {
  const { products, engine, base, allLabel } = useStore();
  const reason = hiddenReason(products, s);
  const source = s.source || 'todos';
  const names: Record<string, string> = {
    todos: engine.key === 'fashion' ? engine.catalogSectionLabel : allLabel,
    nuevos: engine.newArrivalsLabel,
    ofertas: 'Ofertas',
    destacados: engine.featuredLabel,
  };
  const title = source.startsWith('cat:')
    ? source.slice(4)
    : names[source] || allLabel;
  if (reason) return <Missing s={s} label={s.title || title} text={reason} />;

  const all = pickProducts(products, s);
  const list = all.slice(0, s.limit || 12);
  const to = source.startsWith('cat:')
    ? `${base}/?categoria=${encodeURIComponent(source.slice(4))}`
    : source === 'nuevos' || source === 'ofertas'
    ? `${base}/?ver=${source === 'nuevos' ? 'nuevo' : 'ofertas'}`
    : `${base}/?ver=todo`;
  const rest = all.length > list.length;

  if (s.layout === 'carrusel') {
    return (
      <Shell s={s} className="overflow-hidden">
        <Rail s={s} title={title} to={to} list={list} />
      </Shell>
    );
  }
  return (
    <Shell s={s}>
      <div className="st-wrap">
        <Head s={s} title={title} more={rest && source !== 'todos' ? { label: 'Ver todo', to } : undefined} />
        <ProductList list={list} layout={s.layout} columns={s.columns} />
        {rest && source === 'todos' && (
          <div className="text-center mt-12">
            <Link to={to} className="st-button st-button-outline px-10 py-3.5">
              Ver los {all.length} productos
            </Link>
          </div>
        )}
      </div>
    </Shell>
  );
}

/** Acomodo de una lista de productos. También lo usa la página de catálogo. */
export function ProductList({ list, layout, columns }: { list: Product[]; layout: string; columns?: 2 | 3 | 4 }) {
  const { recipe, categories, isFood } = useStore();

  if (layout === 'menu' || layout === 'por_categoria') {
    const groups = [...categories.map((c) => c.name), '']
      .map((name) => ({ name, items: list.filter((p) => (p.category || '') === name) }))
      .filter((g) => g.items.length > 0);
    return (
      <div className="space-y-12 lg:space-y-20">
        {groups.map((g) =>
          layout === 'menu' ? (
            <div key={g.name || 'otros'} className={groups.length > 1 ? 'lg:grid lg:grid-cols-[1fr_2.6fr] gap-12' : ''}>
              {groups.length > 1 && <h3 className="st-h2 mb-2 lg:mb-0 lg:sticky lg:top-28 self-start">{g.name || 'Más'}</h3>}
              <div className={`divide-y divide-[var(--line)] ${groups.length > 1 ? '' : 'max-w-4xl mx-auto'}`}>
                {g.items.map((p) => (
                  <MenuRow key={p.id} product={p} />
                ))}
              </div>
            </div>
          ) : (
            <div key={g.name || 'otros'}>
              {groups.length > 1 && <h3 className="st-h3 !text-2xl mb-5">{g.name || 'Más'}</h3>}
              <Grid list={g.items} columns={columns || (isFood ? 4 : 3)} />
            </div>
          )
        )}
      </div>
    );
  }
  if (layout === 'lista') {
    return (
      <div className="border-t st-line">
        {list.map((p) => (
          <DetailRow key={p.id} product={p} />
        ))}
      </div>
    );
  }
  if (layout === 'alterno') {
    return (
      <div className="space-y-12 lg:space-y-24">
        {list.map((p, i) => (
          <Feature key={p.id} product={p} flip={i % 2 === 1} />
        ))}
      </div>
    );
  }
  if (layout === 'destacado' && list.length > 1) {
    const [first, ...others] = list;
    return (
      <div className="grid lg:grid-cols-[1.25fr_1fr] gap-x-6 lg:gap-x-10 gap-y-10">
        <BigFeature product={first} />
        <div className={`grid gap-x-3 sm:gap-x-5 gap-y-8 content-start ${others.length > 1 ? 'grid-cols-2' : ''}`}>
          {others.slice(0, others.length === 3 ? 2 : 4).map((p) => (
            <ProductCard key={p.id} product={p} kind={recipe.card === 'ficha' ? 'limpia' : undefined} />
          ))}
        </div>
      </div>
    );
  }
  if (layout === 'mosaico' && list.length > 2) {
    // Ritmo de 7 piezas; las que sobran al final se reparten parejo.
    const spans = ['col-span-2 row-span-2', '', '', 'lg:col-span-2', '', 'col-span-2 lg:col-span-1', 'col-span-2 lg:col-span-2'];
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 auto-rows-[46vw] lg:auto-rows-[21vw] 2xl:auto-rows-[320px] grid-flow-dense gap-3 lg:gap-4">
        {list.map((p, i) => (
          <div key={p.id} className={spans[i % 7]}>
            <ProductCard product={p} kind="sobrepuesta" ratio="h-full" />
          </div>
        ))}
      </div>
    );
  }
  if (layout === 'editorial' && list.length > 2) {
    // Columnas desiguales con caída: grande, chica abajo, chica, grande...
    const spans = [
      'col-span-2 lg:col-span-6', 'lg:col-span-4 lg:col-start-9 lg:mt-40', 'lg:col-span-4 lg:mt-6',
      'col-span-2 lg:col-span-6 lg:col-start-7', 'col-span-2 lg:col-span-5 lg:-mt-32',
    ];
    return (
      <div className="grid grid-cols-2 lg:grid-cols-12 gap-x-3 lg:gap-x-8 gap-y-9 lg:gap-y-16 items-start">
        {list.map((p, i) => (
          <div key={p.id} className={spans[i % 5]}>
            <ProductCard product={p} ratio={i % 5 === 0 || i % 5 === 3 ? 'aspect-[4/5]' : 'aspect-[3/4]'} />
          </div>
        ))}
      </div>
    );
  }
  return <Grid list={list} columns={columns || 4} />;
}

export function Grid({ list, columns = 4 }: { list: Product[]; columns?: 2 | 3 | 4 }) {
  const { recipe } = useStore();
  const cols = { 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'md:grid-cols-3 xl:grid-cols-4' }[columns];
  // Las fichas llevan mucho texto: en celular van de una en una.
  const phone = recipe.card === 'ficha' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2';
  const tight = recipe.card === 'sobrepuesta' || recipe.card === 'marco' || recipe.card === 'ficha';
  return (
    <div className={`grid ${phone} ${cols} ${tight ? 'gap-3 lg:gap-5' : 'gap-x-3 gap-y-9 sm:gap-x-5 lg:gap-x-7 lg:gap-y-14'}`}>
      {list.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

function Rail({ s, title, to, list }: { s: StudioSection; title: string; to: string; list: Product[] }) {
  const rail = useRef<HTMLDivElement>(null);
  const move = (dir: 1 | -1) => rail.current?.scrollBy({ left: dir * rail.current.clientWidth * 0.8, behavior: 'smooth' });
  const arrow = 'w-11 h-11 border st-line st-radius flex items-center justify-center';
  return (
    <>
      <div className="st-wrap">
        <Head s={s} title={title} more={{ label: 'Ver todo', to }} />
      </div>
      <div ref={rail} className="st-rail gap-3 lg:gap-6 px-5 sm:px-8 lg:px-12 scroll-pl-5 sm:scroll-pl-8 lg:scroll-pl-12">
        {list.map((p) => (
          <div key={p.id} className="w-[64vw] sm:w-[280px] lg:w-[23vw] max-w-[380px]">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
      {list.length > 4 && (
        <div className="st-wrap hidden lg:flex gap-2 mt-8">
          <button aria-label="Ver anteriores" onClick={() => move(-1)} className={arrow}>
            <Icon name="back" size={18} />
          </button>
          <button aria-label="Ver siguientes" onClick={() => move(1)} className={arrow}>
            <Icon name="next" size={18} />
          </button>
        </div>
      )}
    </>
  );
}

function Feature({ product, flip }: { product: Product; flip: boolean }) {
  const { to, detail } = useProduct(product);
  return (
    <article className="grid lg:grid-cols-12 gap-6 lg:gap-16 items-center">
      <div className={`relative lg:col-span-7 ${flip ? 'lg:order-2' : ''}`}>
        <Link to={to} tabIndex={-1} aria-hidden className="block aspect-[4/3] overflow-hidden st-surface st-card">
          <Photo src={productImages(product)[0]} name={product.name} width={1300} />
        </Link>
        <Tag product={product} className="absolute top-4 left-4" />
        <Heart product={product} className="absolute top-2 right-2" />
      </div>
      <div className="lg:col-span-5">
        {detail && <p className="text-sm st-muted mb-2">{detail}</p>}
        <h3 className="st-h2">
          <Link to={to} className="st-link">
            {product.name}
          </Link>
        </h3>
        {product.description && <p className="mt-4 text-base lg:text-lg leading-relaxed st-muted line-clamp-4 max-w-prose">{product.description}</p>}
        <div className="mt-6 flex items-center gap-6">
          <Price product={product} className="text-xl" />
          <AddButton product={product} className="px-7" />
        </div>
      </div>
    </article>
  );
}

function BigFeature({ product }: { product: Product }) {
  const { to, detail } = useProduct(product);
  const { recipe } = useStore();
  return (
    <article className="relative flex flex-col">
      <Heart product={product} className="absolute top-2 right-2" />
      <Link
        to={to}
        tabIndex={-1}
        aria-hidden
        className={`relative block overflow-hidden st-surface st-card lg:flex-1 lg:min-h-[480px] lg:aspect-auto ${PHOTO_CLASS[recipe.style.photo === 'alta' ? 'vertical' : recipe.style.photo]}`}
      >
        <span className="lg:absolute inset-0 block w-full h-full">
          <Photo src={productImages(product)[0]} name={product.name} width={1300} />
        </span>
        <Tag product={product} className="absolute top-4 left-4" />
      </Link>
      <div className="pt-5 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-md">
          {detail && <p className="text-sm st-muted mb-1">{detail}</p>}
          <h3 className="st-h2">
            <Link to={to} className="st-link">
              {product.name}
            </Link>
          </h3>
          {product.description && <p className="mt-2 st-muted line-clamp-2">{product.description}</p>}
        </div>
        <div className="flex items-center gap-5">
          <Price product={product} className="text-xl" />
          <AddButton product={product} solid className="px-6" />
        </div>
      </div>
    </article>
  );
}
