import { CSSProperties, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { collection, query, where, getDocs, addDoc, doc, updateDoc, increment } from 'firebase/firestore';
import { db } from '../firebase/config';
import { getBusinessBySlug } from '../context/AuthContext';
import { Business, CartItem, Category, Coupon, OrderItem, Product } from '../types';
import { getPlanFeatures } from '../config/plans';
import { getStoreEngine, getSectionOrder, getStoreTheme } from '../config/storeTemplates';
import { PHOTOS, allowedDesign, backgroundColor, bannerHasContent, cssVars, isDark, loadFont } from '../config/design';
import { applyStorePwa } from '../utils/storePwa';
import { openWhatsApp, waLink } from '../utils/whatsapp';
import { useFavorites } from '../utils/useFavorites';
import InstallBanner from '../components/InstallBanner';
import StoreNav from '../store/StoreNav';
import StoreHero from '../store/StoreHero';
import ProductCard, { CardProps, MenuRow } from '../store/ProductCard';
import ProductPage from '../store/ProductPage';
import CartDrawer, { CustomerData } from '../store/CartDrawer';
import { About, Collections, Faq, Gallery, Section, StoreBanner, StoreFooter } from '../store/StoreSections';
import { Icon, accentStyle, isSoldOut, money, onSale } from '../store/ui';

type Sort = 'relevancia' | 'nuevo' | 'precio_asc' | 'precio_desc';
const HOME_LIMIT = 12;

function keyOf(i: { product: { id: string }; options?: Record<string, string> }) {
  return `${i.product.id}|${JSON.stringify(i.options || {})}`;
}

/**
 * Tienda pública. Vive en /mi-tienda, en /tienda/mi-tienda (enlace anterior) o en
 * la raíz de un dominio propio (base vacía). Tiene tres vistas:
 *   inicio · listado (?ver= ?categoria= ?buscar=) · producto (/producto/:id)
 * Así el carrito y los productos cargados se conservan al navegar.
 */
export default function Store({ slug, base }: { slug: string; base: string }) {
  const { pathname } = useLocation();
  const productId = /^\/producto\/([^/]+)/.exec(pathname.slice(base.length))?.[1];
  const [params] = useSearchParams();
  const navigate = useNavigate();

  // Vista previa del estudio de diseño: la tienda real, dentro de un marco, que
  // recibe los cambios sin guardar. Solo acepta mensajes de este mismo sitio.
  const [isPreview] = useState(() => params.get('preview') === '1' && window.parent !== window);
  const [draft, setDraft] = useState<Partial<Business> | null>(null);
  const [savedBusiness, setBusiness] = useState<Business | null>(null);
  const business = useMemo(
    () => (savedBusiness && draft ? { ...savedBusiness, ...draft } : savedBusiness),
    [savedBusiness, draft]
  );
  const [products, setProducts] = useState<Product[]>([]);
  const [businessCategories, setBusinessCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [sort, setSort] = useState<Sort>('relevancia');

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [customer, setCustomer] = useState<CustomerData>({ name: '', phone: '', notes: '' });
  const [sending, setSending] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [sentUrl, setSentUrl] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState('');
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const { favorites, toggleFavorite, isFavorite } = useFavorites(savedBusiness?.id || slug || 'tienda');
  const cartKey = `bizly-carrito-${slug}`;

  useEffect(() => {
    async function load() {
      if (!slug) return;
      const b = await getBusinessBySlug(slug);
      if (b) {
        const [productSnap, categorySnap] = await Promise.all([
          getDocs(query(collection(db, 'products'), where('businessId', '==', b.id), where('available', '==', true))),
          getDocs(query(collection(db, 'categories'), where('businessId', '==', b.id))),
        ]);
        const list = productSnap.docs.map((d) => d.data() as Product);
        setProducts(list);
        setBusinessCategories(categorySnap.docs.map((d) => d.data() as Category).sort((x, y) => x.createdAt - y.createdAt));

        // El carrito guarda solo ids: precio y existencias se toman siempre de hoy.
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

        // Una visita por sesión: recargar no cuenta otra vez ni gasta la cuota gratis.
        const seenKey = `bizly-visita-${b.id}`;
        let seen = isPreview;
        try {
          seen = seen || sessionStorage.getItem(seenKey) === '1';
          sessionStorage.setItem(seenKey, '1');
        } catch {
          // Navegación privada: se cuenta la visita y ya.
        }
        if (!seen) {
          addDoc(collection(db, 'events'), { businessId: b.id, type: 'store_view', createdAt: Date.now() }).catch(() => {});
        }
      }
      setBusiness(b);
      setLoading(false);
    }
    load().catch(() => {
      setFailed(true);
      setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  function updateCart(next: CartItem[]) {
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

  // Hace la tienda instalable con el nombre/logo/color de ESTE negocio.
  useEffect(() => {
    if (!savedBusiness || isPreview) return;
    return applyStorePwa(savedBusiness, base);
  }, [savedBusiness, isPreview, base]);

  useEffect(() => {
    if (!isPreview) return;
    function onMessage(e: MessageEvent) {
      if (e.origin !== window.location.origin || e.data?.type !== 'bizly-design') return;
      setDraft(e.data.draft);
    }
    window.addEventListener('message', onMessage);
    window.parent.postMessage({ type: 'bizly-preview-ready' }, window.location.origin);
    return () => window.removeEventListener('message', onMessage);
  }, [isPreview]);

  const planFeatures = business ? getPlanFeatures(business) : null;
  // En la vista previa se puede probar todo; al público solo le llega lo que incluye el plan.
  const design = allowedDesign(business?.design, isPreview ? 3 : planFeatures?.designLevel || 0);
  useEffect(() => loadFont(design.font), [design.font]);

  // ---------- Qué se está viendo ----------
  const activeCategory = params.get('categoria');
  const search = params.get('buscar') || '';
  const see = params.get('ver');
  const listing = !productId && !!(activeCategory || search || see);
  const product = productId ? products.find((p) => p.id === productId) : undefined;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [productId, activeCategory, search, see]);

  useEffect(() => {
    if (!product || !savedBusiness) return;
    const previous = document.title;
    document.title = `${product.name} | ${savedBusiness.name}`;
    if (!isPreview) {
      addDoc(collection(db, 'events'), {
        businessId: savedBusiness.id,
        type: 'product_view',
        productId: product.id,
        createdAt: Date.now(),
      }).catch(() => {});
    }
    return () => {
      document.title = previous;
    };
  }, [product, savedBusiness, isPreview]);

  // Primero en el orden que puso el dueño; después las que solo existen en productos.
  const categories = useMemo(() => {
    const used = Array.from(new Set(products.map((p) => p.category).filter(Boolean)));
    const ordered = businessCategories.map((c) => c.name).filter((n) => used.includes(n));
    return [...ordered, ...used.filter((u) => !ordered.includes(u))];
  }, [products, businessCategories]);

  const results = useMemo(() => {
    let list = [...products];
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
    else list.sort((a, b) => Number(b.featured) - Number(a.featured) || b.createdAt - a.createdAt);
    // Lo agotado, al final.
    return list.sort((a, b) => Number(isSoldOut(a)) - Number(isSoldOut(b)));
  }, [products, activeCategory, see, search, sort, favorites]);

  const closeCart = useCallback(() => setCartOpen(false), []);

  // ---------- Carrito ----------
  function addToCart(p: Product, quantity = 1, options: Record<string, string> = {}) {
    if (isSoldOut(p)) return;
    const item: CartItem = { product: p, quantity, options };
    const key = keyOf(item);
    const max = p.stock ?? Infinity;
    const existing = cart.find((i) => keyOf(i) === key);
    updateCart(
      existing
        ? cart.map((i) => (keyOf(i) === key ? { ...i, quantity: Math.min(max, i.quantity + quantity) } : i))
        : [...cart, { ...item, quantity: Math.min(max, quantity) }]
    );
    setSentUrl('');
    setOrderError('');
    setCartOpen(true);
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
  const cartCount = cart.reduce((n, i) => n + i.quantity, 0);

  async function applyCoupon() {
    if (!business || !couponInput.trim()) return;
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

  async function sendOrder() {
    if (!business || cart.length === 0) return;
    if (isPreview) {
      setOrderError('Esta es la vista previa: aquí no se mandan pedidos.');
      return;
    }
    if (!customer.name.trim()) {
      setOrderError('Escribe tu nombre para hacer el pedido.');
      return;
    }
    setOrderError('');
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
    updateCart([]);
    setCoupon(null);
    setSending(false);
    openWhatsApp(business.whatsapp, message);
  }

  // ---------- Pantallas ----------
  if (loading) return <StoreSkeleton />;

  if (!business) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white px-6 text-center">
        <h1 className="text-2xl font-bold">{failed ? 'No se pudo abrir la tienda' : 'Esta tienda no existe'}</h1>
        <p className="mt-2 text-black/60">
          {failed ? 'Revisa tu internet y vuelve a cargar la página.' : 'Revisa que el enlace esté bien escrito.'}
        </p>
      </div>
    );
  }

  const accent = business.primaryColor || '#2E8B00';
  const engine = getStoreEngine(business);
  const theme = getStoreTheme(isPreview || planFeatures!.designLevel >= 2 ? business : { ...business, theme: 'minimalista' });
  const sections = getSectionOrder(business).filter((k) => k === 'catalogo' || !(business.hiddenSections || []).includes(k));
  const isFood = engine.key === 'food' || engine.key === 'restaurant';
  const allLabel = isFood ? 'Menú' : engine.key === 'business' ? 'Catálogo' : 'Productos';
  const radius = { redondo: ['999px', '10px'], suave: ['12px', '8px'], recto: ['0px', '0px'] }[
    design.buttons || (theme.key === 'elegante' ? 'recto' : theme.key === 'audaz' ? 'redondo' : 'suave')
  ];
  const photoClass =
    (design.photo && PHOTOS[design.photo]?.className) || (engine.key === 'fashion' ? 'aspect-[4/5]' : 'aspect-square');
  const cover = isPreview || planFeatures!.customCover ? business.coverUrl : undefined;
  const heroProduct = products.find((p) => p.featured && p.imageUrl) || products.find((p) => p.imageUrl);
  const heroImage = cover || heroProduct?.imageUrl;

  const cardProps = (p: Product): CardProps => ({
    product: p,
    to: `${base}/producto/${p.id}`,
    engine,
    photoClass,
    radiusClass: theme.cardRadiusClass,
    centered: theme.key === 'elegante',
    favorite: isFavorite(p.id),
    onFavorite: () => toggleFavorite(p.id),
    onAdd: () => (p.options?.length ? navigate(`${base}/producto/${p.id}`) : addToCart(p)),
  });
  const grid = (list: Product[]) => (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-3 gap-y-9 sm:gap-x-5 lg:gap-x-7 lg:gap-y-14">
      {list.map((p) => (
        <ProductCard key={p.id} {...cardProps(p)} />
      ))}
    </div>
  );
  const catalog = (list: Product[]) => {
    if (engine.key !== 'restaurant') return grid(list);
    const groups = [...categories, ''].map((c) => ({ c, items: list.filter((p) => (p.category || '') === c) }));
    return (
      <div className="space-y-12">
        {groups
          .filter((g) => g.items.length > 0)
          .map((g) => (
            <div key={g.c || 'otros'}>
              {g.c && !activeCategory && <h3 className="text-2xl font-bold mb-1">{g.c}</h3>}
              <div className="grid lg:grid-cols-2 lg:gap-x-14">
                {g.items.map((p) => (
                  <MenuRow key={p.id} {...cardProps(p)} />
                ))}
              </div>
            </div>
          ))}
      </div>
    );
  };

  // Con pocos productos, repetirlos en varias secciones se ve vacío: solo va el catálogo.
  const enough = products.length > 4;
  const promos = products.filter((p) => (onSale(p) || p.badge === 'promocion') && !isSoldOut(p));
  const featured = products.filter((p) => p.featured && !isSoldOut(p));
  const newest = products.filter((p) => !isSoldOut(p)).sort((a, b) => b.createdAt - a.createdAt).slice(0, 4);
  const limit = engine.key === 'restaurant' ? Infinity : HOME_LIMIT;
  const collections = categories.map((name) => ({
    name,
    image:
      businessCategories.find((c) => c.name === name)?.imageUrl ||
      products.find((p) => p.category === name && p.imageUrl && p.id !== heroProduct?.id)?.imageUrl ||
      products.find((p) => p.category === name && p.imageUrl)?.imageUrl,
  }));

  const listingTitle = activeCategory
    ? activeCategory
    : search
    ? `Resultados para “${search}”`
    : see === 'favoritos'
    ? 'Tus favoritos'
    : see === 'ofertas'
    ? 'Ofertas'
    : see === 'nuevo'
    ? engine.newArrivalsLabel
    : allLabel;

  const home = (
    <>
      <StoreHero
        business={business}
        image={heroImage}
        imageIsCover={!!cover}
        theme={theme}
        layout={design.header || 'tarjeta'}
        ctaLabel={isFood ? 'Ver menú' : engine.key === 'business' ? 'Ver catálogo' : 'Comprar ahora'}
        ctaTo={`${base}/?ver=todo`}
      />
      {products.length === 0 ? (
        <p className="st-wrap py-24 text-center text-lg st-muted">{engine.emptyStateLabel}</p>
      ) : (
        <>
          {collections.length >= 2 && (
            <Section title={isFood ? '¿Qué se te antoja?' : 'Compra por categoría'} theme={theme}>
              <Collections items={collections} base={base} theme={theme} />
            </Section>
          )}
          {sections.map((key) => {
            if (key === 'nuevos_lanzamientos' && products.length >= 8) {
              return (
                <Section key={key} title={engine.newArrivalsLabel} theme={theme} more={{ label: 'Ver todo', to: `${base}/?ver=nuevo` }}>
                  {grid(newest)}
                </Section>
              );
            }
            if (key === 'promociones' && enough && promos.length > 0) {
              return (
                <Section key={key} title="Ofertas" theme={theme} more={{ label: 'Ver todo', to: `${base}/?ver=ofertas` }}>
                  {grid(promos.slice(0, 4))}
                </Section>
              );
            }
            if (key === 'destacados' && enough && featured.length > 1) {
              return (
                <Section key={key} title={isFood ? 'Los favoritos de la casa' : 'Destacados'} theme={theme}>
                  {grid(featured.slice(0, 8))}
                </Section>
              );
            }
            if (key === 'catalogo') {
              return (
                <Section key={key} title={allLabel} theme={theme}>
                  {catalog(results.slice(0, limit))}
                  {results.length > limit && (
                    <div className="text-center mt-12">
                      <Link to={`${base}/?ver=todo`} className="st-button st-button-outline px-10 py-3.5">
                        Ver los {results.length} productos
                      </Link>
                    </div>
                  )}
                </Section>
              );
            }
            return null;
          })}
        </>
      )}
      {bannerHasContent(design) && <StoreBanner banner={design.banner!} to={`${base}/?ver=todo`} theme={theme} />}
      {business.aboutText && <About business={business} image={design.gallery?.[0]?.url} theme={theme} />}
      {!!design.gallery?.length && (
        <Section title="Conócenos" theme={theme}>
          <Gallery images={design.gallery} businessName={business.name} theme={theme} />
        </Section>
      )}
      {!!design.faq?.length && (
        <Section title="Preguntas frecuentes" theme={theme}>
          <Faq items={design.faq} />
        </Section>
      )}
      {!isPreview && <InstallBanner slug={business.slug} businessName={business.name} />}
    </>
  );

  const list = (
    <div className="st-wrap pt-10 lg:pt-16">
      <h1 className={`text-4xl lg:text-6xl leading-tight text-balance ${theme.headingWeightClass}`}>{listingTitle}</h1>
      {categories.length > 1 && !search && see !== 'favoritos' && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar mt-7 -mx-5 px-5 sm:mx-0 sm:px-0">
          {[{ label: 'Todo', to: `${base}/?ver=todo`, on: !activeCategory }].concat(
            categories.map((c) => ({ label: c, to: `${base}/?categoria=${encodeURIComponent(c)}`, on: activeCategory === c }))
          ).map((c) => (
            <Link
              key={c.to}
              to={c.to}
              aria-current={c.on ? 'page' : undefined}
              className="shrink-0 px-5 py-2.5 border text-sm font-medium st-radius"
              style={
                c.on
                  ? { backgroundColor: 'var(--ink)', color: 'var(--store-bg)', borderColor: 'var(--ink)' }
                  : { borderColor: 'var(--line)' }
              }
            >
              {c.label}
            </Link>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between border-b st-line py-4 mt-5 mb-8 text-sm">
        <span className="st-muted" aria-live="polite">
          {results.length} {results.length === 1 ? 'producto' : 'productos'}
        </span>
        <select
          aria-label="Ordenar"
          value={sort}
          onChange={(e) => setSort(e.target.value as Sort)}
          className="st-input font-medium py-1 pr-1 cursor-pointer"
        >
          <option value="relevancia">Recomendados</option>
          <option value="nuevo">Más nuevos</option>
          <option value="precio_asc">Precio: menor a mayor</option>
          <option value="precio_desc">Precio: mayor a menor</option>
        </select>
      </div>
      {results.length > 0 ? (
        catalog(results)
      ) : (
        <div className="py-20 text-center">
          <p className="text-lg">
            {see === 'favoritos'
              ? 'Toca el corazón de un producto para guardarlo aquí.'
              : search
              ? 'No encontramos nada con esa búsqueda. Prueba con otra palabra.'
              : 'No hay productos aquí por ahora.'}
          </p>
          <Link to={`${base}/?ver=todo`} className="st-button px-8 py-3.5 mt-7" style={accentStyle}>
            Ver todos los productos
          </Link>
        </div>
      )}
    </div>
  );

  const related = product
    ? [
        ...products.filter((p) => p.id !== product.id && p.category === product.category),
        ...products.filter((p) => p.id !== product.id && p.category !== product.category),
      ]
        .filter((p) => !isSoldOut(p))
        .slice(0, 4)
    : [];

  const detail = product ? (
    <ProductPage
      product={product}
      business={business}
      base={base}
      engine={engine}
      theme={theme}
      allLabel={allLabel}
      favorite={isFavorite(product.id)}
      onFavorite={() => toggleFavorite(product.id)}
      onAdd={(quantity, options) => addToCart(product, quantity, options)}
      related={
        related.length > 0 && (
          <div className="-mx-5 sm:-mx-8 lg:-mx-12">
            <Section title="También te puede gustar" theme={theme}>
              {grid(related)}
            </Section>
          </div>
        )
      }
    />
  ) : (
    <div className="st-wrap py-28 text-center">
      <h1 className="text-3xl font-bold">Este producto ya no está disponible</h1>
      <Link to={`${base}/?ver=todo`} className="st-button px-8 py-3.5 mt-7" style={accentStyle}>
        Ver todos los productos
      </Link>
    </div>
  );

  return (
    <div
      className="store-root min-h-screen"
      style={
        {
          ...cssVars(design, accent),
          '--radius': radius[0],
          '--radius-sm': radius[1],
          colorScheme: isDark(backgroundColor(design)) ? 'dark' : 'light',
        } as CSSProperties
      }
    >
      {design.announcement && (
        <p className="text-center text-sm font-medium px-4 py-2.5" style={accentStyle}>
          {design.announcement}
        </p>
      )}
      <StoreNav
        business={business}
        base={base}
        categories={categories}
        allLabel={allLabel}
        cartCount={cartCount}
        favoriteCount={favorites.length}
        onCart={() => setCartOpen(true)}
        onSearch={(text) => navigate(`${base}/?buscar=${encodeURIComponent(text)}`)}
      />

      <main>{productId ? detail : listing ? list : home}</main>

      <StoreFooter
        business={business}
        base={base}
        categories={categories}
        allLabel={allLabel}
        showBranding={!planFeatures!.removeBranding}
      />

      {!productId && (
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

      {cartOpen && (
        <CartDrawer
          base={base}
          cart={cart}
          keyOf={keyOf}
          onQuantity={(key, quantity) => updateCart(cart.map((i) => (keyOf(i) === key ? { ...i, quantity } : i)))}
          onRemove={(key) => updateCart(cart.filter((i) => keyOf(i) !== key))}
          onClose={closeCart}
          subtotal={subtotal}
          discount={discount}
          total={total}
          coupon={coupon}
          couponInput={couponInput}
          onCouponInput={setCouponInput}
          onApplyCoupon={applyCoupon}
          onRemoveCoupon={() => setCoupon(null)}
          couponError={couponShort ? `Tu cupón pide una compra mínima de ${money(coupon!.minOrderAmount!)} MXN.` : couponError}
          checkingCoupon={checkingCoupon}
          customer={customer}
          onCustomer={setCustomer}
          onSend={sendOrder}
          sending={sending}
          error={orderError}
          sentUrl={sentUrl}
        />
      )}
    </div>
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
