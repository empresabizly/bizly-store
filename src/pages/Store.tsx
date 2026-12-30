import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { collection, query, where, getDocs, addDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { getBusinessBySlug } from '../context/AuthContext';
import {
  Business,
  Product,
  CartItem,
  BUSINESS_CATEGORIES,
  OrderItem,
  PRODUCT_BADGE_LABELS,
  Category,
  Coupon,
} from '../types';
import { getPlanFeatures } from '../config/plans';
import { getStoreEngine, getSectionOrder, getStoreTheme } from '../config/storeTemplates';
import { applyStorePwa } from '../utils/storePwa';
import InstallBanner from '../components/InstallBanner';
import StoreHeader from '../components/StoreHeader';
import { StoreBanner, StoreGallery, StoreFaq } from '../components/StoreExtras';
import { allowedDesign, bannerHasContent, BUTTONS, PHOTOS, cssVars, backgroundColor, isDark, loadFont } from '../config/design';
import { waLink, openWhatsApp } from '../utils/whatsapp';
import { useFavorites } from '../utils/useFavorites';

type SortOption = 'relevancia' | 'precio_asc' | 'precio_desc' | 'nuevo';

export default function Store() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  // Vista previa del estudio de diseño: la tienda real, dentro de un marco, que
  // recibe los cambios sin guardar. Solo acepta mensajes de este mismo sitio.
  const isPreview = params.get('preview') === '1' && window.parent !== window;
  const [draft, setDraft] = useState<Partial<Business> | null>(null);
  const [savedBusiness, setBusiness] = useState<Business | null>(null);
  const business = useMemo(
    () => (savedBusiness && draft ? { ...savedBusiness, ...draft } : savedBusiness),
    [savedBusiness, draft]
  );
  const [products, setProducts] = useState<Product[]>([]);
  const [businessCategories, setBusinessCategories] = useState<Category[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cartOpen, setCartOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortOption>('relevancia');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [sendingOrder, setSendingOrder] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState('');
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const { favorites, toggleFavorite, isFavorite } = useFavorites(business?.id || slug || 'tienda');

  useEffect(() => {
    async function load() {
      if (!slug) return;
      const b = await getBusinessBySlug(slug);
      setBusiness(b);
      if (b) {
        const q = query(collection(db, 'products'), where('businessId', '==', b.id), where('available', '==', true));
        const snap = await getDocs(q);
        setProducts(snap.docs.map((d) => d.data() as Product));

        const catQ = query(collection(db, 'categories'), where('businessId', '==', b.id));
        const catSnap = await getDocs(catQ);
        setBusinessCategories(catSnap.docs.map((d) => d.data() as Category));

        // Registro de visita, silencioso. Una por sesión: recargar la página no
        // cuenta como otra visita (ni gasta la cuota gratis de Firebase).
        const seenKey = `bizly-visita-${b.id}`;
        let seen = isPreview;
        try {
          seen = seen || sessionStorage.getItem(seenKey) === '1';
          sessionStorage.setItem(seenKey, '1');
        } catch {
          // Navegación privada sin almacenamiento: se cuenta la visita y ya.
        }
        if (!seen) {
          addDoc(collection(db, 'events'), {
            businessId: b.id,
            type: 'store_view',
            createdAt: Date.now(),
          }).catch(() => {});
        }
      }
      setLoading(false);
    }
    load();
  }, [slug]);

  // Hace la tienda instalable con el nombre/logo/color de ESTE negocio.
  useEffect(() => {
    if (!savedBusiness || isPreview) return;
    return applyStorePwa(savedBusiness);
  }, [savedBusiness, isPreview]);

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

  function openProductDetail(product: Product) {
    setSelectedProduct(product);
    if (business && !isPreview) {
      addDoc(collection(db, 'events'), {
        businessId: business.id,
        type: 'product_view',
        productId: product.id,
        createdAt: Date.now(),
      }).catch(() => {});
    }
  }

  function addToCart(product: Product, quantity = 1) {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + quantity } : i
        );
      }
      return [...prev, { product, quantity }];
    });
    setCartOpen(true);
    setSelectedProduct(null);
  }

  function updateQuantity(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((i) => (i.product.id === productId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  }

  const subtotal = cart.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const discountAmount = appliedCoupon
    ? appliedCoupon.type === 'percentage'
      ? Math.round((subtotal * appliedCoupon.value) / 100)
      : Math.min(appliedCoupon.value, subtotal)
    : 0;
  const total = Math.max(0, subtotal - discountAmount);
  const cartCount = cart.reduce((n, i) => n + i.quantity, 0);

  async function applyCoupon() {
    if (!business || !couponInput.trim()) return;
    setCouponError('');
    setCheckingCoupon(true);
    const normalizedCode = couponInput.trim().toUpperCase();

    try {
      const q = query(
        collection(db, 'coupons'),
        where('businessId', '==', business.id),
        where('code', '==', normalizedCode)
      );
      const snap = await getDocs(q);
      if (snap.empty) {
        setCouponError('Ese código no existe.');
        setCheckingCoupon(false);
        return;
      }
      const found = snap.docs[0].data() as Coupon;

      if (!found.active) {
        setCouponError('Este cupón ya no está activo.');
      } else if (found.expiresAt && found.expiresAt < Date.now()) {
        setCouponError('Este cupón ya expiró.');
      } else if (found.usageLimit !== undefined && found.usageCount >= found.usageLimit) {
        setCouponError('Este cupón ya alcanzó su límite de usos.');
      } else if (found.minOrderAmount && subtotal < found.minOrderAmount) {
        setCouponError(`Este cupón requiere una compra mínima de $${found.minOrderAmount} MXN.`);
      } else {
        setAppliedCoupon(found);
        setCouponInput('');
      }
    } catch {
      setCouponError('No se pudo validar el cupón. Intenta de nuevo.');
    }
    setCheckingCoupon(false);
  }

  function removeCoupon() {
    setAppliedCoupon(null);
    setCouponError('');
  }

  async function sendOrder() {
    if (!business || cart.length === 0) return;
    if (isPreview) {
      setOrderError('Esta es la vista previa: aquí no se mandan pedidos.');
      return;
    }
    if (!customerName.trim()) {
      setOrderError('Escribe tu nombre para enviar el pedido.');
      return;
    }
    setOrderError('');
    setSendingOrder(true);

    const items: OrderItem[] = cart.map((i) => ({
      productId: i.product.id,
      name: i.product.name,
      price: i.product.price,
      quantity: i.quantity,
    }));

    try {
      await addDoc(collection(db, 'orders'), {
        businessId: business.id,
        items,
        total,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim() || null,
        status: 'nuevo',
        createdAt: Date.now(),
        ...(appliedCoupon ? { couponCode: appliedCoupon.code, discountAmount } : {}),
      });
      if (appliedCoupon) {
        await updateDoc(doc(db, 'coupons', appliedCoupon.id), { usageCount: appliedCoupon.usageCount + 1 }).catch(
          () => {}
        );
      }
    } catch {
      // Si falla el guardado, igual dejamos que el pedido se mande por WhatsApp.
    }

    const lines = cart.map((i) => `- ${i.product.name} x${i.quantity}: $${i.product.price * i.quantity} MXN`);
    const message = [
      `Hola, soy ${customerName.trim()}. Quiero realizar este pedido en ${business.name}:`,
      '',
      ...lines,
      '',
      `Subtotal: $${subtotal} MXN`,
      ...(appliedCoupon ? [`Cupón ${appliedCoupon.code}: -$${discountAmount} MXN`] : []),
      `Total: $${total} MXN`,
      '',
      'Gracias.',
    ].join('\n');
    openWhatsApp(business.whatsapp, message);
    setSendingOrder(false);
    setAppliedCoupon(null);
  }

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category).filter(Boolean))),
    [products]
  );

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (activeCategory) list = list.filter((p) => p.category === activeCategory);
    if (showFavoritesOnly) list = list.filter((p) => favorites.includes(p.id));
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) => p.name.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q)
      );
    }
    if (sort === 'precio_asc') list.sort((a, b) => a.price - b.price);
    else if (sort === 'precio_desc') list.sort((a, b) => b.price - a.price);
    else if (sort === 'nuevo') list.sort((a, b) => b.createdAt - a.createdAt);
    return list;
  }, [products, activeCategory, search, sort, showFavoritesOnly, favorites]);

  function scrollTo(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function customCategoryIcon(categoryName: string): string | undefined {
    return businessCategories.find((c) => c.name.toLowerCase() === categoryName.toLowerCase())?.imageUrl;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bizly-cream text-black/40">
        Cargando tienda...
      </div>
    );
  }

  if (!business) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bizly-cream text-black/40">
        Esta tienda no existe o fue movida.
      </div>
    );
  }

  const accent = business.primaryColor || '#2E8B00';
  const categoryLabel = BUSINESS_CATEGORIES.find((c) => c.value === business.category)?.label;
  const showBranding = !planFeatures!.removeBranding;
  const engine = getStoreEngine(business);
  const sectionOrder = getSectionOrder(business);
  const hiddenSections = business.hiddenSections || [];
  // Los destacados salen en su propia sección; si está oculta, van en el catálogo.
  const featuredHidden = hiddenSections.includes('destacados');
  const featured = featuredHidden ? [] : filteredProducts.filter((p) => p.featured);
  const rest = featuredHidden ? filteredProducts : filteredProducts.filter((p) => !p.featured);
  const theme = getStoreTheme(isPreview || planFeatures!.designLevel >= 2 ? business : { ...business, theme: 'minimalista' });
  const coverUrl = isPreview || planFeatures!.customCover ? business.coverUrl : undefined;
  const dark = isDark(backgroundColor(design));
  const photoClass = design.photo ? PHOTOS[design.photo]?.className : undefined;
  const buttonRadiusClass = (design.buttons && BUTTONS[design.buttons]?.className) || theme.buttonRadiusClass;
  const cardRadiusClass = theme.cardRadiusClass;
  const cardShadowClass = theme.cardShadowClass;
  const newArrivals = [...products].sort((a, b) => b.createdAt - a.createdAt).slice(0, 4);
  const showNewArrivals = !activeCategory && !search.trim() && !showFavoritesOnly && sort === 'relevancia' && products.length >= 4;
  const promotions = filteredProducts.filter((p) => p.badge === 'promocion');

  return (
    <div
      className={`store-root min-h-screen pb-24 ${dark ? 'store-dark' : ''}`}
      style={cssVars(design, accent) as React.CSSProperties}
    >
      {design.announcement && (
        <p
          className="text-center text-xs font-semibold px-4 py-2"
          style={{ backgroundColor: accent, color: 'var(--accent-on)' }}
        >
          {design.announcement}
        </p>
      )}

      {/* Nav superior */}
      <nav className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b">
        <div className="max-w-3xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            {business.logoUrl && (
              <img src={business.logoUrl} alt="" className="w-7 h-7 rounded-full object-cover shrink-0" />
            )}
            <span className="font-heading font-semibold text-sm truncate">{business.name}</span>
          </div>
          <button
            onClick={() => setCartOpen(true)}
            className="flex items-center gap-1.5 text-sm font-medium text-white px-3 py-1.5 rounded-full shrink-0"
            style={{ backgroundColor: accent, color: 'var(--accent-on)' }}
          >
            🛒 {cartCount}
          </button>
        </div>
      </nav>

      <StoreHeader
        business={business}
        coverUrl={coverUrl}
        engine={engine}
        theme={theme}
        accent={accent}
        categoryLabel={categoryLabel}
        buttonRadiusClass={buttonRadiusClass}
        layout={design.header || 'tarjeta'}
      />

      {bannerHasContent(design) && (
        <StoreBanner
          banner={design.banner!}
          accent={accent}
          buttonRadiusClass={buttonRadiusClass}
          onClick={() => scrollTo('catalogo')}
        />
      )}

      <InstallBanner slug={business.slug} businessName={business.name} accent={accent} />

      {/* Buscador + orden */}
      <div id="catalogo" className="max-w-3xl mx-auto px-6 pt-8 scroll-mt-16">
        <div className="bg-white rounded-2xl shadow-sm p-3 flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            placeholder={`Buscar en ${engine.catalogSectionLabel.toLowerCase()}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 px-4 py-2.5 rounded-xl bg-black/[0.03] text-sm focus:outline-none"
          />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            className="px-4 py-2.5 rounded-xl bg-black/[0.03] text-sm"
          >
            <option value="relevancia">Relevancia</option>
            <option value="nuevo">Más nuevos</option>
            <option value="precio_asc">Precio: menor a mayor</option>
            <option value="precio_desc">Precio: mayor a menor</option>
          </select>
        </div>
      </div>

      {business.deliveryInfo && (
        <div className="max-w-3xl mx-auto px-6 pt-4">
          <div
            className="rounded-2xl px-4 py-3 text-sm font-medium flex items-center gap-2"
            style={{ backgroundColor: `${accent}12`, color: 'var(--accent-text)' }}
          >
            🚚 {business.deliveryInfo}
          </div>
        </div>
      )}

      {/* Categorías */}
      {categories.length >= 1 && (
        <div className="max-w-3xl mx-auto px-6 pt-6">
          <p className="text-xs text-black/40 mb-2 font-medium">Explora por categoría</p>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              onClick={() => setActiveCategory(null)}
              className="shrink-0 px-4 py-2 rounded-full text-xs font-medium border bg-white text-black/60 border-black/10"
              style={
                !activeCategory
                  ? { backgroundColor: accent, color: 'var(--accent-on)', borderColor: accent }
                  : undefined
              }
            >
              Todo
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className="shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium border bg-white text-black/60 border-black/10"
                style={
                  activeCategory === cat
                    ? { backgroundColor: accent, color: 'var(--accent-on)', borderColor: accent }
                    : undefined
                }
              >
                {customCategoryIcon(cat) && (
                  <img src={customCategoryIcon(cat)} alt="" className="w-4 h-4 rounded-full object-cover" />
                )}
                {cat}
              </button>
            ))}
          </div>
        </div>
      )}

      <main className="max-w-3xl mx-auto px-6 py-8">
        {showFavoritesOnly && (
          <div className="flex items-center justify-between mb-6 bg-white rounded-xl shadow-sm px-4 py-3">
            <span className="text-sm font-medium">❤️ Viendo tus favoritos</span>
            <button onClick={() => setShowFavoritesOnly(false)} className="text-xs font-medium" style={{ color: 'var(--accent-text)' }}>
              Ver todo
            </button>
          </div>
        )}
        {products.length === 0 ? (
          <p className="text-center text-black/40 py-16">{engine.emptyStateLabel}</p>
        ) : filteredProducts.length === 0 ? (
          <p className="text-center text-black/40 py-16">
            {showFavoritesOnly ? 'Todavía no tienes favoritos guardados.' : 'No encontramos productos con esa búsqueda.'}
          </p>
        ) : (
          <div className="space-y-10">
            {sectionOrder.map((key) => {
              if (hiddenSections.includes(key) && key !== 'catalogo') return null;

              if (key === 'nuevos_lanzamientos' && showNewArrivals) {
                return (
                  <section key={key}>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="font-heading text-lg font-bold flex items-center gap-2">
                        <span className={`${theme.accentBarWidthClass} h-5 rounded-full`} style={{ backgroundColor: accent, color: 'var(--accent-on)' }} />
                        🆕 {engine.newArrivalsLabel}
                      </h2>
                      <button
                        onClick={() => scrollTo('catalogo')}
                        className="text-xs font-medium"
                        style={{ color: 'var(--accent-text)' }}
                      >
                        Ver todo
                      </button>
                    </div>
                    <div className="flex gap-4 overflow-x-auto no-scrollbar pb-1">
                      {newArrivals.map((p) => (
                        <div key={p.id} className="w-40 shrink-0">
                          <ProductCard photoClass={photoClass} product={p} onAdd={addToCart} onOpenDetail={() => openProductDetail(p)} engine={engine} accent={accent} buttonRadiusClass={buttonRadiusClass} cardRadiusClass={cardRadiusClass} cardShadowClass={cardShadowClass} isFavorite={isFavorite(p.id)} onToggleFavorite={() => toggleFavorite(p.id)} />
                        </div>
                      ))}
                    </div>
                  </section>
                );
              }

              if (key === 'promociones' && promotions.length > 0) {
                return (
                  <section key={key}>
                    <div
                      className="rounded-2xl p-4 mb-4 flex items-center gap-2"
                      style={{ backgroundColor: `${accent}12` }}
                    >
                      <span className="text-xl">🏷️</span>
                      <h2 className="font-heading text-lg font-semibold" style={{ color: 'var(--accent-text)' }}>
                        Promociones
                      </h2>
                    </div>
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                      {promotions.map((p) => (
                        <ProductCard photoClass={photoClass} key={p.id} product={p} onAdd={addToCart} onOpenDetail={() => openProductDetail(p)} engine={engine} accent={accent} buttonRadiusClass={buttonRadiusClass} cardRadiusClass={cardRadiusClass} cardShadowClass={cardShadowClass} isFavorite={isFavorite(p.id)} onToggleFavorite={() => toggleFavorite(p.id)} highlight />
                      ))}
                    </div>
                  </section>
                );
              }

              if (key === 'destacados' && featured.length > 0) {
                return (
                  <section key={key}>
                    <h2 className="font-heading text-lg font-bold mb-4 flex items-center gap-2">
                      <span className={`${theme.accentBarWidthClass} h-5 rounded-full`} style={{ backgroundColor: accent, color: 'var(--accent-on)' }} />
                      ⭐ Destacados
                    </h2>
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                      {featured.map((p) => (
                        <ProductCard photoClass={photoClass} key={p.id} product={p} onAdd={addToCart} onOpenDetail={() => openProductDetail(p)} engine={engine} accent={accent} buttonRadiusClass={buttonRadiusClass} cardRadiusClass={cardRadiusClass} cardShadowClass={cardShadowClass} isFavorite={isFavorite(p.id)} onToggleFavorite={() => toggleFavorite(p.id)} highlight />
                      ))}
                    </div>
                  </section>
                );
              }

              if (key === 'catalogo') {
                return (
                  <section key={key}>
                    <h2 className="font-heading text-lg font-bold mb-4 flex items-center gap-2">
                      <span className={`${theme.accentBarWidthClass} h-5 rounded-full`} style={{ backgroundColor: accent, color: 'var(--accent-on)' }} />
                      {engine.catalogSectionLabel}
                    </h2>
                    {engine.key === 'business' && (
                      <div className="space-y-3">
                        {rest.map((p) => (
                          <ProductListRow key={p.id} product={p} onAdd={addToCart} onOpenDetail={() => openProductDetail(p)} engine={engine} accent={accent} buttonRadiusClass={buttonRadiusClass} cardRadiusClass={cardRadiusClass} cardShadowClass={cardShadowClass} isFavorite={isFavorite(p.id)} onToggleFavorite={() => toggleFavorite(p.id)} />
                        ))}
                      </div>
                    )}
                    {engine.key === 'restaurant' && (
                      <div className="space-y-6">
                        {(activeCategory ? [activeCategory] : categories.length > 0 ? categories : ['']).map((cat) => {
                          const items = rest.filter((p) => (cat ? p.category === cat : !p.category));
                          if (items.length === 0) return null;
                          return (
                            <div key={cat || 'sin-categoria'}>
                              {cat && <h3 className="text-sm font-semibold text-black/70 mb-2">{cat}</h3>}
                              <div className="space-y-3">
                                {items.map((p) => (
                                  <RestaurantMenuRow key={p.id} product={p} onAdd={addToCart} onOpenDetail={() => openProductDetail(p)} engine={engine} accent={accent} cardRadiusClass={cardRadiusClass} cardShadowClass={cardShadowClass} isFavorite={isFavorite(p.id)} onToggleFavorite={() => toggleFavorite(p.id)} />
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {engine.key !== 'business' && engine.key !== 'restaurant' && (
                      <div className={`grid gap-5 ${engine.key === 'fashion' ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-3'}`}>
                        {rest.map((p) => (
                          <ProductCard photoClass={photoClass} key={p.id} product={p} onAdd={addToCart} onOpenDetail={() => openProductDetail(p)} engine={engine} accent={accent} buttonRadiusClass={buttonRadiusClass} cardRadiusClass={cardRadiusClass} cardShadowClass={cardShadowClass} isFavorite={isFavorite(p.id)} onToggleFavorite={() => toggleFavorite(p.id)} />
                        ))}
                      </div>
                    )}
                  </section>
                );
              }

              return null;
            })}
          </div>
        )}
      </main>

      {!!design.gallery?.length && <StoreGallery images={design.gallery} businessName={business.name} />}

      {business.aboutText && (
        <section className="max-w-3xl mx-auto px-6 pb-10">
          <div className="bg-white rounded-2xl shadow-sm p-6">
            <h2 className="font-heading text-lg font-semibold mb-3">Sobre nosotros</h2>
            <p className="text-sm text-black/60 leading-relaxed whitespace-pre-line">{business.aboutText}</p>
          </div>
        </section>
      )}

      {!!design.faq?.length && <StoreFaq items={design.faq} />}

      <footer className="border-t mt-4 bg-white">
        <div className="max-w-3xl mx-auto px-6 py-10">
          <div className="flex flex-col sm:flex-row sm:justify-between gap-8">
            <div className="text-center sm:text-left">
              {business.logoUrl ? (
                <img src={business.logoUrl} alt={business.name} className="w-10 h-10 rounded-full object-cover mx-auto sm:mx-0" />
              ) : (
                <div
                  className="w-10 h-10 rounded-full text-white flex items-center justify-center font-heading font-bold mx-auto sm:mx-0"
                  style={{ backgroundColor: accent, color: 'var(--accent-on)' }}
                >
                  {business.name.charAt(0).toUpperCase()}
                </div>
              )}
              <p className="font-heading font-semibold text-sm mt-2">{business.name}</p>
              {business.description && (
                <p className="text-xs text-black/40 mt-1 max-w-xs">{business.description}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-8 text-center sm:text-left">
              <div>
                <p className="text-xs font-semibold text-black/70 mb-2">Contacto</p>
                <ul className="space-y-1.5 text-xs text-black/50">
                  <li>
                    <a href={waLink(business.whatsapp)} target="_blank" rel="noreferrer">
                      💬 WhatsApp
                    </a>
                  </li>
                  {business.location && <li>📍 {business.location}</li>}
                  {engine.showSchedule && business.schedule && <li>🕒 {business.schedule}</li>}
                </ul>
              </div>

              {(business.socialLinks?.instagram || business.socialLinks?.facebook) && (
                <div>
                  <p className="text-xs font-semibold text-black/70 mb-2">Síguenos</p>
                  <ul className="space-y-1.5 text-xs text-black/50">
                    {business.socialLinks?.instagram && (
                      <li>
                        <a
                          href={`https://instagram.com/${business.socialLinks.instagram.replace('@', '')}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          📷 Instagram
                        </a>
                      </li>
                    )}
                    {business.socialLinks?.facebook && (
                      <li>
                        <a href={business.socialLinks.facebook} target="_blank" rel="noreferrer">
                          📘 Facebook
                        </a>
                      </li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <div className="border-t mt-8 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-black/30">
            <span>© {new Date().getFullYear()} {business.name}. Todos los derechos reservados.</span>
            {showBranding && (
              <Link to="/" className="underline underline-offset-2">
                Creado con Bizly Store
              </Link>
            )}
          </div>
        </div>
      </footer>

      {/* Carrito lateral */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/40" onClick={() => setCartOpen(false)} />
          <div className="relative bg-white w-full max-w-sm h-full flex flex-col shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b">
              <h3 className="font-heading font-semibold">Tu pedido</h3>
              <button onClick={() => setCartOpen(false)} className="text-black/40 text-xl leading-none">
                ×
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {cart.length === 0 ? (
                <p className="text-sm text-black/40 text-center py-10">Todavía no agregas productos.</p>
              ) : (
                cart.map((i) => (
                  <div key={i.product.id} className="flex items-center justify-between text-sm">
                    <div className="min-w-0">
                      <p className="truncate">{i.product.name}</p>
                      <p className="text-xs text-black/40">${i.product.price} MXN</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <button onClick={() => updateQuantity(i.product.id, -1)} className="w-6 h-6 rounded-full bg-black/5">
                        −
                      </button>
                      <span>{i.quantity}</span>
                      <button onClick={() => updateQuantity(i.product.id, 1)} className="w-6 h-6 rounded-full bg-black/5">
                        +
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t px-5 py-4 space-y-3">
                {appliedCoupon ? (
                  <div className="flex items-center justify-between bg-bizly-green/10 rounded-lg px-3 py-2 text-xs">
                    <span className="font-medium">
                      🎟️ {appliedCoupon.code} aplicado (-
                      {appliedCoupon.type === 'percentage' ? `${appliedCoupon.value}%` : `$${appliedCoupon.value} MXN`})
                    </span>
                    <button onClick={removeCoupon} className="text-black/40 font-medium">
                      Quitar
                    </button>
                  </div>
                ) : (
                  <div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Código de descuento"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        className="flex-1 px-3 py-2 border rounded-lg text-sm focus:outline-none uppercase"
                      />
                      <button
                        onClick={applyCoupon}
                        disabled={checkingCoupon || !couponInput.trim()}
                        className="px-4 py-2 rounded-lg bg-black/5 text-xs font-semibold disabled:opacity-50"
                      >
                        {checkingCoupon ? '...' : 'Aplicar'}
                      </button>
                    </div>
                    {couponError && <p className="text-xs text-red-600 mt-1">{couponError}</p>}
                  </div>
                )}

                <div className="space-y-1">
                  {appliedCoupon && (
                    <>
                      <div className="flex items-center justify-between text-xs text-black/50">
                        <span>Subtotal</span>
                        <span>${subtotal} MXN</span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-bizly-green">
                        <span>Descuento</span>
                        <span>-${discountAmount} MXN</span>
                      </div>
                    </>
                  )}
                  <div className="flex items-center justify-between font-semibold text-sm">
                    <span>Total</span>
                    <span>${total} MXN</span>
                  </div>
                </div>

                <input
                  type="text"
                  placeholder="Tu nombre"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none"
                />
                <input
                  type="tel"
                  placeholder="Tu teléfono (opcional)"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none"
                />
                {orderError && <p className="text-xs text-red-600">{orderError}</p>}
                <button
                  onClick={sendOrder}
                  disabled={sendingOrder}
                  className="w-full py-3 rounded-full text-white text-sm font-semibold disabled:opacity-60"
                  style={{ backgroundColor: accent, color: 'var(--accent-on)' }}
                >
                  {sendingOrder ? 'Enviando...' : 'Finalizar pedido por WhatsApp'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          engine={engine}
          accent={accent}
          buttonRadiusClass={buttonRadiusClass}
          isFavorite={isFavorite(selectedProduct.id)}
          onToggleFavorite={() => toggleFavorite(selectedProduct.id)}
          onClose={() => setSelectedProduct(null)}
          onAdd={addToCart}
        />
      )}

      {/* Barra persistente de carrito (solo móvil, estilo apps de comida) */}
      {cart.length > 0 && !cartOpen && (
        <button
          onClick={() => setCartOpen(true)}
          className="fixed bottom-[68px] inset-x-4 z-40 sm:hidden rounded-full text-white text-sm font-semibold py-3 px-5 shadow-lg flex items-center justify-between"
          style={{ backgroundColor: accent, color: 'var(--accent-on)' }}
        >
          <span>🛒 {cartCount} {cartCount === 1 ? 'producto' : 'productos'}</span>
          <span>${total} MXN · Ver pedido →</span>
        </button>
      )}

      {/* Navegación inferior estilo app (solo móvil) */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white border-t flex sm:hidden">
        <button onClick={() => scrollTo('inicio')} className="flex-1 py-3 text-center text-xs text-black/60">
          🏠<br />Inicio
        </button>
        <button
          onClick={() => {
            setShowFavoritesOnly(false);
            scrollTo('catalogo');
          }}
          className="flex-1 py-3 text-center text-xs text-black/60"
        >
          🗂️<br />{engine.key === 'food' ? 'Menú' : 'Catálogo'}
        </button>
        <button
          onClick={() => {
            setShowFavoritesOnly(true);
            scrollTo('catalogo');
          }}
          className="flex-1 py-3 text-center text-xs text-black/60 relative"
          style={showFavoritesOnly ? { color: 'var(--accent-text)' } : undefined}
        >
          {showFavoritesOnly ? '❤️' : '🤍'}<br />Favoritos
          {favorites.length > 0 && (
            <span
              className="absolute top-1 right-1/3 text-[10px] text-white rounded-full w-4 h-4 flex items-center justify-center"
              style={{ backgroundColor: accent, color: 'var(--accent-on)' }}
            >
              {favorites.length}
            </span>
          )}
        </button>
        <button onClick={() => setCartOpen(true)} className="flex-1 py-3 text-center text-xs text-black/60 relative">
          🛒<br />{engine.key === 'food' ? 'Pedido' : 'Carrito'}
          {cartCount > 0 && (
            <span
              className="absolute top-1 right-1/3 text-[10px] text-white rounded-full w-4 h-4 flex items-center justify-center"
              style={{ backgroundColor: accent, color: 'var(--accent-on)' }}
            >
              {cartCount}
            </span>
          )}
        </button>
        <a
          href={waLink(business.whatsapp)}
          target="_blank"
          rel="noreferrer"
          className="flex-1 py-3 text-center text-xs text-black/60"
        >
          💬<br />Contacto
        </a>
      </div>
    </div>
  );
}

function ProductCard({
  product,
  onAdd,
  onOpenDetail,
  engine,
  accent,
  buttonRadiusClass,
  cardRadiusClass = 'rounded-2xl',
  cardShadowClass = 'shadow-sm',
  isFavorite = false,
  onToggleFavorite,
  highlight = false,
  photoClass,
}: {
  product: Product;
  onAdd: (p: Product) => void;
  onOpenDetail: () => void;
  engine: ReturnType<typeof getStoreEngine>;
  accent: string;
  buttonRadiusClass: string;
  cardRadiusClass?: string;
  cardShadowClass?: string;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  highlight?: boolean;
  photoClass?: string;
}) {
  const badgeLabel = engine.showBadges && product.badge ? PRODUCT_BADGE_LABELS[product.badge] : null;

  const heartButton = onToggleFavorite && (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onToggleFavorite();
      }}
      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 shadow-sm flex items-center justify-center text-sm z-10"
      aria-label="Favorito"
    >
      {isFavorite ? '❤️' : '🤍'}
    </button>
  );

  // Motor Food: imagen protagonista con degradado y precio superpuesto (estilo menú apetitoso)
  if (engine.cardStyle === 'food') {
    return (
      <div
        onClick={onOpenDetail}
        className={`relative ${cardRadiusClass} overflow-hidden ${cardShadowClass} transition hover:shadow-md hover:-translate-y-0.5 ${photoClass || 'aspect-square'} cursor-pointer`}
        style={highlight ? { boxShadow: `0 0 0 2px ${accent}` } : undefined}
      >
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-black/5 flex items-center justify-center text-black/20 text-xs">
            Sin imagen
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
        {heartButton}
        {(badgeLabel || product.featured) && (
          <span
            className="absolute top-2 left-2 text-white text-[10px] font-semibold px-2 py-1 rounded-full"
            style={{ backgroundColor: accent, color: 'var(--accent-on)' }}
          >
            {badgeLabel || 'Destacado'}
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 p-3 text-white">
          <p className="font-semibold text-sm leading-tight">{product.name}</p>
          <div className="flex items-center justify-between mt-1">
            <span className="font-bold text-sm">${product.price} MXN</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onAdd(product);
              }}
              className="w-8 h-8 rounded-full flex items-center justify-center text-white text-lg font-bold shrink-0"
              style={{ backgroundColor: accent, color: 'var(--accent-on)' }}
              aria-label={engine.addButtonLabel}
            >
              +
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Motor Fashion: tarjeta editorial, minimalista, imagen vertical, texto discreto
  if (engine.cardStyle === 'fashion') {
    return (
      <div className="group cursor-pointer" onClick={onOpenDetail}>
        <div className={`relative ${photoClass || 'aspect-[4/5]'} bg-black/5 overflow-hidden ${cardRadiusClass}`}>
          {heartButton}
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-cover transition group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-black/20 text-xs">Sin imagen</div>
          )}
          {(badgeLabel || product.featured) && (
            <span className="absolute top-2 left-2 bg-white/90 text-black/70 text-[10px] font-semibold px-2 py-1 rounded-full tracking-wide uppercase">
              {badgeLabel || 'Destacado'}
            </span>
          )}
        </div>
        <div className="mt-2.5 text-center">
          <p className="text-xs uppercase tracking-wide text-black/70 font-medium">{product.name}</p>
          <p className="text-sm font-semibold mt-0.5" style={{ color: 'var(--accent-text)' }}>
            ${product.price} MXN
          </p>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onAdd(product);
            }}
            className="mt-2 text-[11px] uppercase tracking-wide font-semibold border-b pb-0.5"
            style={{ borderColor: accent, color: 'var(--accent-text)' }}
          >
            {engine.addButtonLabel}
          </button>
        </div>
      </div>
    );
  }

  // Motor Business: tarjeta informativa, corporativa, con marca/modelo si aplica
  return (
    <div
      onClick={onOpenDetail}
      className={`bg-white ${cardShadowClass} overflow-hidden transition hover:shadow-md cursor-pointer ${cardRadiusClass}`}
      style={highlight ? { boxShadow: `0 0 0 1px ${accent}55` } : undefined}
    >
      <div className={`relative ${photoClass || 'aspect-square'} bg-black/5 flex items-center justify-center text-black/20 text-xs`}>
        {heartButton}
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
        ) : (
          'Sin imagen'
        )}
        {(badgeLabel || product.featured) && (
          <span
            className="absolute top-2 left-2 text-white text-[10px] font-semibold px-2 py-1 rounded-full"
            style={{ backgroundColor: accent, color: 'var(--accent-on)' }}
          >
            {badgeLabel || 'Destacado'}
          </span>
        )}
      </div>
      <div className="p-4">
        <p className="font-medium">{product.name}</p>
        {engine.showBrandModel && (product.brand || product.model) && (
          <p className="text-xs text-black/40 mt-0.5">
            {[product.brand, product.model].filter(Boolean).join(' · ')}
          </p>
        )}
        {product.description && <p className="text-xs text-black/50 mt-1 line-clamp-2">{product.description}</p>}
        <div className="flex items-center justify-between mt-3">
          <span className="font-semibold" style={{ color: 'var(--accent-text)' }}>
            ${product.price} MXN
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onAdd(product);
            }}
            className={`px-3 py-1.5 ${buttonRadiusClass} btn-dark bg-bizly-dark text-white text-xs font-medium`}
          >
            {engine.addButtonLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Layout de lista (no cuadrícula) para el motor Business — se siente más
 * como un directorio de servicios/catálogo corporativo que como tienda de
 * productos físicos.
 */
function ProductListRow({
  product,
  onAdd,
  onOpenDetail,
  engine,
  accent,
  buttonRadiusClass,
  cardRadiusClass = 'rounded-xl',
  cardShadowClass = 'shadow-sm',
  isFavorite = false,
  onToggleFavorite,
}: {
  product: Product;
  onAdd: (p: Product) => void;
  onOpenDetail: () => void;
  engine: ReturnType<typeof getStoreEngine>;
  accent: string;
  buttonRadiusClass: string;
  cardRadiusClass?: string;
  cardShadowClass?: string;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
}) {
  const badgeLabel = engine.showBadges && product.badge ? PRODUCT_BADGE_LABELS[product.badge] : null;
  return (
    <div
      onClick={onOpenDetail}
      className={`bg-white ${cardRadiusClass} ${cardShadowClass} p-4 flex items-center gap-4 cursor-pointer hover:shadow-md transition`}
    >
      <div className="relative w-20 h-20 rounded-lg bg-black/5 overflow-hidden shrink-0 flex items-center justify-center text-black/20 text-[10px]">
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
        ) : (
          'Sin imagen'
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-medium truncate">{product.name}</p>
          {(badgeLabel || product.featured) && (
            <span
              className="text-[10px] font-semibold px-2 py-0.5 rounded-full text-white shrink-0"
              style={{ backgroundColor: accent, color: 'var(--accent-on)' }}
            >
              {badgeLabel || 'Destacado'}
            </span>
          )}
        </div>
        {engine.showBrandModel && (product.brand || product.model) && (
          <p className="text-xs text-black/40">{[product.brand, product.model].filter(Boolean).join(' · ')}</p>
        )}
        {product.description && <p className="text-xs text-black/50 mt-0.5 line-clamp-1">{product.description}</p>}
        <p className="font-semibold text-sm mt-1" style={{ color: 'var(--accent-text)' }}>
          ${product.price} MXN
        </p>
      </div>
      <div className="flex flex-col items-center gap-2 shrink-0">
        {onToggleFavorite && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite();
            }}
            className="text-lg"
            aria-label="Favorito"
          >
            {isFavorite ? '❤️' : '🤍'}
          </button>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onAdd(product);
          }}
          className={`px-3 py-1.5 ${buttonRadiusClass} btn-dark bg-bizly-dark text-white text-xs font-medium whitespace-nowrap`}
        >
          {engine.addButtonLabel}
        </button>
      </div>
    </div>
  );
}

/**
 * Fila de menú estilo Uber Eats / Rappi: información a la izquierda, foto
 * pequeña a la derecha con el botón "+" superpuesto en su esquina.
 */
function RestaurantMenuRow({
  product,
  onAdd,
  onOpenDetail,
  engine,
  accent,
  cardRadiusClass = 'rounded-2xl',
  cardShadowClass = 'shadow-sm',
  isFavorite = false,
  onToggleFavorite,
}: {
  product: Product;
  onAdd: (p: Product) => void;
  onOpenDetail: () => void;
  engine: ReturnType<typeof getStoreEngine>;
  accent: string;
  cardRadiusClass?: string;
  cardShadowClass?: string;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
}) {
  const badgeLabel = engine.showBadges && product.badge ? PRODUCT_BADGE_LABELS[product.badge] : null;
  return (
    <div
      onClick={onOpenDetail}
      className={`bg-white ${cardRadiusClass} ${cardShadowClass} p-3 flex items-center gap-3 cursor-pointer hover:shadow-md transition`}
    >
      <div className="flex-1 min-w-0">
        {(badgeLabel || product.featured) && (
          <span className="text-[10px] font-semibold" style={{ color: 'var(--accent-text)' }}>
            {badgeLabel || 'Destacado'}
          </span>
        )}
        <p className="font-semibold text-sm truncate">{product.name}</p>
        {product.description && (
          <p className="text-xs text-black/45 mt-0.5 line-clamp-2">{product.description}</p>
        )}
        <p className="font-bold text-sm mt-1.5">${product.price} MXN</p>
      </div>

      <div className="relative w-24 h-24 rounded-xl bg-black/5 overflow-hidden shrink-0">
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-black/20 text-[10px]">Sin foto</div>
        )}
        {onToggleFavorite && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite();
            }}
            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-white/90 shadow-sm flex items-center justify-center text-xs"
            aria-label="Favorito"
          >
            {isFavorite ? '❤️' : '🤍'}
          </button>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onAdd(product);
          }}
          className="absolute bottom-1.5 right-1.5 w-7 h-7 rounded-full flex items-center justify-center text-white text-base font-bold shadow-sm"
          style={{ backgroundColor: accent, color: 'var(--accent-on)' }}
          aria-label={engine.addButtonLabel}
        >
          +
        </button>
      </div>
    </div>
  );
}

/**
 * Página de detalle de producto — lo que más aleja a Bizly Store de sentirse
 * como un "menú" y lo acerca a un ecommerce real: foto grande, información
 * completa, selector de cantidad, y agregar desde ahí.
 */
function ProductDetailModal({
  product,
  engine,
  accent,
  buttonRadiusClass,
  isFavorite,
  onToggleFavorite,
  onClose,
  onAdd,
}: {
  product: Product;
  engine: ReturnType<typeof getStoreEngine>;
  accent: string;
  buttonRadiusClass: string;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onClose: () => void;
  onAdd: (p: Product, quantity: number) => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const badgeLabel = engine.showBadges && product.badge ? PRODUCT_BADGE_LABELS[product.badge] : null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white w-full sm:max-w-lg sm:rounded-3xl rounded-t-3xl max-h-[90vh] overflow-y-auto shadow-xl">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center text-lg z-10"
        >
          ×
        </button>
        <button
          onClick={onToggleFavorite}
          className="absolute top-3 left-3 w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center text-sm z-10"
        >
          {isFavorite ? '❤️' : '🤍'}
        </button>

        <div className="aspect-square bg-black/5">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-black/20 text-sm">Sin imagen</div>
          )}
        </div>

        <div className="p-6">
          {badgeLabel && (
            <span
              className="inline-block text-[10px] font-semibold px-2 py-1 rounded-full text-white mb-2"
              style={{ backgroundColor: accent, color: 'var(--accent-on)' }}
            >
              {badgeLabel}
            </span>
          )}
          <h2 className="font-heading text-xl font-bold">{product.name}</h2>
          {engine.showBrandModel && (product.brand || product.model) && (
            <p className="text-sm text-black/40 mt-0.5">
              {[product.brand, product.model].filter(Boolean).join(' · ')}
            </p>
          )}
          <p className="font-bold text-2xl mt-2" style={{ color: 'var(--accent-text)' }}>
            ${product.price} MXN
          </p>
          {product.description && (
            <p className="text-sm text-black/60 leading-relaxed mt-3">{product.description}</p>
          )}
          {product.stock !== undefined && (
            <p className="text-xs text-black/40 mt-2">
              {product.stock > 0 ? `${product.stock} disponibles` : 'Sin stock'}
            </p>
          )}

          <div className="flex items-center gap-4 mt-6">
            <div className="flex items-center border rounded-full">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-9 h-9 flex items-center justify-center text-lg"
              >
                −
              </button>
              <span className="w-8 text-center text-sm font-medium">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => q + 1)}
                className="w-9 h-9 flex items-center justify-center text-lg"
              >
                +
              </button>
            </div>
            <button
              onClick={() => onAdd(product, quantity)}
              className={`flex-1 py-3 ${buttonRadiusClass} text-white text-sm font-semibold`}
              style={{ backgroundColor: accent, color: 'var(--accent-on)' }}
            >
              {engine.addButtonLabel} · ${product.price * quantity} MXN
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
