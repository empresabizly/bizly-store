import { CSSProperties, MouseEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Business, Product } from '../types';
import { getPlanFeatures } from '../config/plans';
import { getStoreEngine } from '../config/storeTemplates';
import { allowedDesign } from '../config/design';
import { resolveRecipe } from '../config/recipes';
import { STUDIO_LEVEL, styleVars } from '../config/studio';
import { loadFonts } from '../config/fonts';
import { applyStorePwa } from '../utils/storePwa';
import { waLink } from '../utils/whatsapp';
import { useFavorites } from '../utils/useFavorites';
import DemoBar from '../demos/DemoBar';
import type { Demo } from '../demos/data';
import InstallBanner from '../components/InstallBanner';
import CartDrawer from '../store/CartDrawer';
import Listing, { Sort } from '../store/Listing';
import ProductPage from '../store/ProductPage';
import Sections from '../store/sections';
import { ProductList } from '../store/sections/Products';
import StoreFooter from '../store/StoreFooter';
import StoreNav from '../store/StoreNav';
import { StoreContextValue, StoreProvider } from '../store/StoreContext';
import { useCart } from '../store/useCart';
import { logEvent, useStoreData } from '../store/useStoreData';
import { usePreview } from '../store/usePreview';
import { Icon, accentStyle, isSoldOut, onSale } from '../store/ui';

/**
 * Tienda pública. Vive en /mi-tienda, en /tienda/mi-tienda (enlace anterior) o en
 * la raíz de un dominio propio (base vacía). Tiene tres vistas:
 *   inicio · listado (?ver= ?categoria= ?buscar=) · producto (/producto/:id)
 * Así el carrito y los productos cargados se conservan al navegar.
 *
 * Este archivo solo conecta piezas: los datos (useStoreData), el carrito
 * (useCart), la receta de diseño (config/recipes) y quien la dibuja (store/sections).
 */
export default function Store({ slug, base, demo }: { slug: string; base: string; demo?: Demo }) {
  const { pathname } = useLocation();
  const productId = /^\/producto\/([^/]+)/.exec(pathname.slice(base.length))?.[1];
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const [isPreview] = useState(() => params.get('preview') === '1' && window.parent !== window);
  const { draft, selected } = usePreview(isPreview, base);
  const [products, setProducts] = useState<Product[]>([]);
  const data = useStoreData(slug, isPreview, (list) => {
    setProducts(list);
    shop.restore(list);
  }, demo);
  const savedBusiness = data.business;
  const business = useMemo<Business | null>(
    () => (savedBusiness && draft ? { ...savedBusiness, ...draft } : savedBusiness),
    [savedBusiness, draft]
  );
  const shop = useCart(business, slug, isPreview, !!demo);
  const { favorites, toggleFavorite, isFavorite } = useFavorites(savedBusiness?.id || slug || 'tienda');
  const [sort, setSort] = useState<Sort>('relevancia');

  // Hace la tienda instalable con el nombre/logo/color de ESTE negocio.
  useEffect(() => {
    if (!savedBusiness || isPreview || demo) return;
    return applyStorePwa(savedBusiness, base);
  }, [savedBusiness, isPreview, base, demo]);

  // ---------- Diseño ----------
  const planFeatures = business ? getPlanFeatures(business) : null;
  // En la vista previa se puede probar todo; al público solo le llega lo que incluye el plan.
  const level = isPreview ? STUDIO_LEVEL : planFeatures?.designLevel || 0;
  const design = useMemo(() => allowedDesign(business?.design, level as 0 | 1 | 2 | 3), [business, level]);
  const recipe = useMemo(() => business && resolveRecipe(business, design, level), [business, design, level]);
  const { headingFont = '', bodyFont = '' } = recipe?.style || {};
  useEffect(() => loadFonts([headingFont, bodyFont]), [headingFont, bodyFont]);

  // ---------- Qué se está viendo ----------
  const activeCategory = params.get('categoria');
  const search = params.get('buscar') || '';
  const see = params.get('ver');
  const listing = !productId && !!(activeCategory || search || see);
  // "muestra" = la página de producto que enseña Studio, con el primer producto de la tienda.
  const product = productId ? products.find((p) => p.id === productId) || (isPreview && productId === 'muestra' ? products[0] : undefined) : undefined;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [productId, activeCategory, search, see]);

  useEffect(() => {
    if (!product || !savedBusiness) return;
    const previous = document.title;
    document.title = `${product.name} | ${savedBusiness.name}`;
    if (!isPreview && !demo) logEvent({ businessId: savedBusiness.id, type: 'product_view', productId: product.id });
    return () => {
      document.title = previous;
    };
  }, [product, savedBusiness, isPreview]);

  // Orden de la casa: destacados, después lo más nuevo, y lo agotado al final.
  const ordered = useMemo(
    () =>
      [...products].sort(
        (a, b) =>
          Number(isSoldOut(a)) - Number(isSoldOut(b)) || Number(b.featured) - Number(a.featured) || b.createdAt - a.createdAt
      ),
    [products]
  );

  const results = useMemo(() => {
    let list = [...ordered];
    if (activeCategory) list = list.filter((p) => p.category === activeCategory);
    if (see === 'favoritos') list = list.filter((p) => favorites.includes(p.id));
    if (see === 'ofertas') list = list.filter((p) => onSale(p) || p.badge === 'promocion');
    if (search) {
      const plain = (t?: string) => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const words = plain(search).split(/\s+/).filter(Boolean);
      list = list.filter((p) => {
        const text = plain([p.name, p.description, p.category, p.brand, p.model].join(' '));
        return words.every((w) => text.includes(w));
      });
    }
    if (sort === 'precio_asc') list.sort((a, b) => a.price - b.price);
    else if (sort === 'precio_desc') list.sort((a, b) => b.price - a.price);
    else if (sort === 'nuevo' || see === 'nuevo') list.sort((a, b) => b.createdAt - a.createdAt);
    return list.sort((a, b) => Number(isSoldOut(a)) - Number(isSoldOut(b)));
  }, [ordered, activeCategory, see, search, sort, favorites]);

  const { setOpen } = shop;
  const closeCart = useCallback(() => setOpen(false), [setOpen]);

  // ---------- Pantallas ----------
  if (data.loading) return <StoreSkeleton />;

  if (!business || !recipe) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white px-6 text-center">
        <h1 className="text-2xl font-bold">{data.failed ? 'No se pudo abrir la tienda' : 'Esta tienda no existe'}</h1>
        <p className="mt-2 text-black/60">
          {data.failed ? 'Revisa tu internet y vuelve a cargar la página.' : 'Revisa que el enlace esté bien escrito.'}
        </p>
      </div>
    );
  }

  const engine = getStoreEngine(business);
  const isFood = engine.key === 'food' || engine.key === 'restaurant';
  const allLabel = isFood ? 'Menú' : engine.key === 'business' ? 'Catálogo' : 'Productos';
  const context: StoreContextValue = {
    business,
    base,
    engine,
    recipe,
    design,
    products: ordered,
    categories: data.categories,
    cover: isPreview || planFeatures!.customCover ? business.coverUrl : undefined,
    preview: isPreview,
    isFood,
    allLabel,
    isFavorite,
    onFavorite: toggleFavorite,
    onAdd: (p) => (p.options?.length ? navigate(`${base}/producto/${p.id}`) : shop.add(p)),
  };

  // Sin productos, el catálogo del motor se queda como un aviso claro.
  const home = (
    <>
      <Sections sections={recipe.sections} />
      {products.length === 0 && !isPreview && <p className="st-wrap py-24 text-center text-lg st-muted">{engine.emptyStateLabel}</p>}
      {!isPreview && !demo && <InstallBanner slug={business.slug} businessName={business.name} />}
    </>
  );

  const list = (
    <Listing
      results={results}
      title={
        activeCategory ||
        (search
          ? `Resultados para “${search}”`
          : ({ favoritos: 'Tus favoritos', ofertas: 'Ofertas', nuevo: engine.newArrivalsLabel } as Record<string, string>)[see || ''] || allLabel)
      }
      activeCategory={activeCategory}
      emptyText={
        see === 'favoritos'
          ? 'Toca el corazón de un producto para guardarlo aquí.'
          : search
          ? 'No encontramos nada con esa búsqueda. Prueba con otra palabra.'
          : 'No hay productos aquí por ahora.'
      }
      showCategories={!search && see !== 'favoritos'}
      sort={sort}
      onSort={setSort}
    />
  );

  const related = product
    ? [
        ...ordered.filter((p) => p.id !== product.id && p.category === product.category),
        ...ordered.filter((p) => p.id !== product.id && p.category !== product.category),
      ]
        .filter((p) => !isSoldOut(p))
        .slice(0, 4)
    : [];

  const detail = product ? (
    <>
      <ProductPage product={product} onAdd={(quantity, options) => shop.add(product, quantity, options)} />
      {related.length > 0 && (
        <section className="st-wrap st-sec">
          <h2 className="st-h2 mb-7 lg:mb-10">También te puede gustar</h2>
          <ProductList list={related} layout="cuadricula" columns={4} />
        </section>
      )}
    </>
  ) : (
    <div className="st-wrap py-28 text-center">
      <h1 className="st-h2">Este producto ya no está disponible</h1>
      <Link to={`${base}/?ver=todo`} className="st-button st-cta mt-7">
        Ver todos los productos
      </Link>
    </div>
  );

  const { style } = recipe;
  return (
    <StoreProvider value={context}>
      <div
        className="store-root min-h-screen flex flex-col"
        data-fill={style.buttonFill}
        data-photo={style.photoEffect}
        data-borders={style.borders}
        data-motion={isPreview ? undefined : style.motion}
        data-studio={isPreview && business.studio?.active ? '' : undefined}
        style={styleVars(style, business.primaryColor || '#2E8B00') as CSSProperties}
        onClickCapture={demo ? stopWhatsApp : undefined}
      >
        {selected && <style>{`[data-section="${CSS.escape(selected)}"]::after{content:'';position:absolute;inset:0;border:2px solid #2E8B00;pointer-events:none;z-index:40}`}</style>}
        {design.announcement && (
          <p className="text-center text-sm font-medium px-4 py-2.5" style={accentStyle}>
            {design.announcement}
          </p>
        )}
        <StoreNav
          cartCount={shop.count}
          favoriteCount={favorites.length}
          onCart={() => setOpen(true)}
          onSearch={(text) => navigate(`${base}/?buscar=${encodeURIComponent(text)}`)}
        />

        <main className="flex-1">{productId ? detail : listing ? list : home}</main>

        <StoreFooter showBranding={!planFeatures!.removeBranding} />

        {demo && !isPreview && <DemoBar demo={demo} />}
        {!productId && !demo && (
          <a
            href={waLink(business.whatsapp)}
            target="_blank"
            rel="noreferrer"
            aria-label="Escribir por WhatsApp"
            className="fixed bottom-5 right-5 z-20 w-14 h-14 rounded-full flex items-center justify-center shadow-lg"
            style={accentStyle}
          >
            <Icon name="chat" size={26} />
          </a>
        )}

        {shop.open && <CartDrawer base={base} onClose={closeCart} {...shop.drawer} />}
      </div>
    </StoreProvider>
  );
}

/** Silueta de la tienda mientras carga, en vez de un texto suelto. */
function StoreSkeleton() {
  return (
    <div className="min-h-screen bg-white" role="status" aria-label="Cargando tienda">
      <div className="h-16 lg:h-20 border-b border-black/10" />
      <div className="h-[55vh] bg-black/[0.05] animate-pulse motion-reduce:animate-none" />
      <div className="st-wrap grid grid-cols-2 lg:grid-cols-4 gap-5 pt-14">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="aspect-[4/5] bg-black/[0.05] animate-pulse motion-reduce:animate-none" />
        ))}
      </div>
    </div>
  );
}

/** Las tiendas de ejemplo no tienen a quién escribirle. */
function stopWhatsApp(e: MouseEvent) {
  if ((e.target as Element).closest?.('a[href*="wa.me"]')) e.preventDefault();
}
