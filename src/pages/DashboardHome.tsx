import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';
import { loadProducts } from '../data/catalog';
import { useAuth } from '../context/AuthContext';
import PanelLayout from '../components/PanelLayout';
import { Business, Product, Order, ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '../types';
import { PLAN_FEATURES, TRIAL_PLAN, isTrial, trialEnded } from '../config/plans';
import { tipsFor } from '../growth/advice';
import TrialOffer from '../components/TrialOffer';
import { playNotificationSound, requestNotificationPermission, showBrowserNotification } from '../utils/notifications';
import ShareStoreCard from '../components/ShareStoreCard';
import { InstallCard } from '../components/InstallApp';

export default function DashboardHome() {
  const { user, business, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadedProducts, setLoadedProducts] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [newOrderBanner, setNewOrderBanner] = useState<Order | null>(null);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'denied'
  );
  const knownOrderIds = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!authLoading && !business) navigate('/onboarding', { replace: true });
  }, [authLoading, business, navigate]);

  useEffect(() => {
    if (!business) return;

    loadProducts(business.id)
      .then((list) => {
        setProducts(list);
        setLoadedProducts(true);
      })
      .catch(() => {});

    // Escucha en tiempo real: cualquier pedido nuevo aparece al instante,
    // sin recargar la página, mientras tengas esta pestaña abierta.
    const unsub = onSnapshot(query(collection(db, 'orders'), where('businessId', '==', business.id)), (snap) => {
      const ordersList = snap.docs.map((d) => ({ ...(d.data() as Order), id: d.id }));
      ordersList.sort((a, b) => b.createdAt - a.createdAt);

      if (knownOrderIds.current === null) {
        // Primera carga: solo registramos qué pedidos ya existían, sin avisar.
        knownOrderIds.current = new Set(ordersList.map((o) => o.id));
      } else {
        const brandNew = ordersList.find((o) => !knownOrderIds.current!.has(o.id));
        if (brandNew) {
          knownOrderIds.current.add(brandNew.id);
          playNotificationSound();
          setNewOrderBanner(brandNew);
          showBrowserNotification('Nuevo pedido', `${brandNew.customerName} — $${brandNew.total} MXN`);
        }
      }

      setOrders(ordersList);
      setLoadingData(false);
    });

    return unsub;
  }, [business]);

  async function handleEnableNotifications() {
    const result = await requestNotificationPermission();
    setNotifPermission(result);
  }

  if (authLoading || !business) {
    return <div className="min-h-screen flex items-center justify-center text-black/50">Cargando...</div>;
  }

  const activeProducts = products.filter((p) => p.available).length;
  const outOfStock = products.filter((p) => p.stock !== undefined && p.stock <= 0).length;
  const newOrders = orders.filter((o) => o.status === 'nuevo').length;
  const completedSales = orders
    .filter((o) => o.status === 'completado')
    .reduce((sum, o) => sum + o.total, 0);
  const recentOrders = orders.slice(0, 5);

  return (
    <PanelLayout active="resumen">

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-6">
        <div>
          <h1 className="font-heading text-2xl font-bold">Hola, {(user?.displayName || business.name).split(' ')[0]}</h1>
          <p className="text-black/60 mt-1">
            {newOrders > 0
              ? `Tienes ${newOrders} ${newOrders === 1 ? 'pedido nuevo' : 'pedidos nuevos'} por atender.`
              : 'Así va tu tienda hoy.'}
          </p>
        </div>

        {newOrderBanner && (
          <div role="status" className="bg-bizly-green text-white rounded-xl p-4 flex items-center justify-between gap-4">
            <p className="font-medium">
              Nuevo pedido de {newOrderBanner.customerName}: ${newOrderBanner.total.toLocaleString('es-MX')}
            </p>
            <div className="flex items-center gap-4 shrink-0">
              <Link to="/dashboard/pedidos" className="text-sm font-semibold underline underline-offset-4">
                Ver pedido
              </Link>
              <button onClick={() => setNewOrderBanner(null)} aria-label="Cerrar aviso" className="text-xl leading-none">
                ×
              </button>
            </div>
          </div>
        )}

        <InstallCard />

        {!loadingData && <SetupSteps business={business} hasProducts={products.length > 0} hasOrders={orders.length > 0} />}

        <PlanNotice business={business} />
        {!loadingData && loadedProducts && <Tips business={business} products={products} orders={orders} />}
        <TrialOffer />

        <dl className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-black/10 rounded-xl overflow-hidden">
          <Metric label="Pedidos nuevos" value={newOrders} />
          <Metric label="Ventas completadas" value={`$${completedSales.toLocaleString('es-MX')}`} />
          <Metric label="Productos a la venta" value={activeProducts} />
          <Metric label="Agotados" value={outOfStock} />
        </dl>

        <ShareStoreCard business={business} />

        <section className="bg-white border border-black/10 rounded-xl">
          <div className="flex items-center justify-between px-5 sm:px-7 pt-6 pb-4">
            <h2 className="font-heading text-lg font-semibold">Pedidos recientes</h2>
            {recentOrders.length > 0 && (
              <Link to="/dashboard/pedidos" className="text-sm font-semibold text-bizly-green">
                Ver todos
              </Link>
            )}
          </div>
          {loadingData ? (
            <p className="px-7 pb-7 text-black/50">Cargando...</p>
          ) : recentOrders.length === 0 ? (
            <p className="px-5 sm:px-7 pb-8 text-black/60">
              Aquí aparecen tus pedidos en cuanto alguien compre. Comparte tu enlace para recibir el primero.
            </p>
          ) : (
            <ul className="divide-y divide-black/10 border-t border-black/10">
              {recentOrders.map((order) => (
                <li key={order.id} className="flex items-center justify-between gap-4 px-5 sm:px-7 py-4">
                  <div className="min-w-0">
                    <p className="font-medium truncate">{order.customerName}</p>
                    <p className="text-sm text-black/50">
                      {new Date(order.createdAt).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${ORDER_STATUS_COLORS[order.status]}`}>
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                    <span className="font-semibold tabular-nums">${order.total.toLocaleString('es-MX')}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-col sm:flex-row sm:items-center gap-x-8 gap-y-3 text-sm">
          {notifPermission === 'default' && (
            <button onClick={handleEnableNotifications} className="font-semibold text-bizly-green text-left">
              Avisarme con sonido cuando llegue un pedido
            </button>
          )}
          <Link to="/dashboard/notas-venta" className="font-semibold text-bizly-green">
            Imprimir hoja para notas de venta
          </Link>
        </div>
      </main>
    </PanelLayout>
  );
}

/** Avisa que el plan o la prueba está por vencer o ya venció. */
function PlanNotice({ business }: { business: Business }) {
  const left = business.planExpiresAt ? Math.ceil((business.planExpiresAt - Date.now()) / 86400000) : null;
  const price = PLAN_FEATURES[TRIAL_PLAN].monthlyPrice;
  let text = '';
  if (trialEnded(business)) text = `Terminó tu prueba. Tu tienda sigue abierta y tu diseño está guardado: recupéralo por $${price} al mes.`;
  else if (isTrial(business) && left !== null && left <= 3)
    text = `Tu prueba termina en ${left} ${left === 1 ? 'día' : 'días'}. Conserva tu diseño y sube a ${PLAN_FEATURES[TRIAL_PLAN].maxProducts} productos por $${price} al mes.`;
  else if (left !== null && left <= 0) text = 'Tu plan venció. Tu tienda sigue activa con el diseño gratis; renueva para recuperar el tuyo.';
  else if (left !== null && left <= 5) text = `Tu ${isTrial(business) ? 'prueba' : 'plan'} vence en ${left} ${left === 1 ? 'día' : 'días'}.`;
  if (!text) return null;
  return (
    <Link
      to="/dashboard/plan"
      className="flex items-center justify-between gap-4 bg-bizly-green/10 border border-bizly-green/40 rounded-xl p-4"
    >
      <span className="text-sm">{text}</span>
      <span className="text-sm font-semibold text-bizly-green shrink-0">Ver planes</span>
    </Link>
  );
}

/** Lo siguiente que más le conviene a esta tienda, según lo que tiene hoy. */
function Tips({ business, products, orders }: { business: Business; products: Product[]; orders: Order[] }) {
  const tips = tipsFor(business, products, orders).slice(0, 3);
  if (!tips.length) return null;
  return (
    <section className="bg-bizly-dark text-white rounded-xl p-5 sm:p-7">
      <h2 className="font-heading text-lg font-semibold">Para vender mejor esta semana</h2>
      <ul className="mt-2 divide-y divide-white/15">
        {tips.map((t) => (
          <li key={t.id} className="py-4 last:pb-0 sm:flex items-center justify-between gap-6">
            <div>
              <p className="font-semibold">{t.title}</p>
              <p className="text-[15px] text-white/75 mt-0.5 max-w-xl">{t.text}</p>
            </div>
            <Link to={t.to} className="mt-3 sm:mt-0 inline-block shrink-0 px-4 py-2.5 rounded-lg bg-bizly-lime text-bizly-dark text-sm font-semibold">
              {t.action}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="p-5 sm:p-7 shadow-[0_0_0_1px_rgb(0_0_0/0.08)]">
      <dt className="text-sm text-black/60">{label}</dt>
      <dd className="text-3xl font-bold mt-1 tabular-nums">{value}</dd>
    </div>
  );
}

/** Pasos para dejar lista la tienda. Desaparece cuando están todos. */
function SetupSteps({ business, hasProducts, hasOrders }: { business: Business; hasProducts: boolean; hasOrders: boolean }) {
  const steps = [
    { done: hasProducts, label: 'Agrega tu primer producto', hint: 'Con una buena foto y su precio.', to: '/dashboard/productos/nuevo' },
    { done: !!business.logoUrl, label: 'Sube tu logo', hint: 'Sale en tu tienda y al compartirla.', to: '/dashboard/configuracion' },
    { done: !!business.tagline, label: 'Escribe la frase de tu portada', hint: 'Es lo primero que leen tus clientes.', to: '/dashboard/diseno' },
    { done: !!business.primaryColor, label: 'Elige tu color y diseño', hint: 'Y mira cómo queda antes de publicarlo.', to: '/dashboard/diseno' },
    { done: hasOrders, label: 'Comparte tu enlace y recibe tu primer pedido', hint: 'Por WhatsApp, Instagram o con tu código QR.', to: '/dashboard/enlace' },
  ];
  const done = steps.filter((s) => s.done).length;
  if (done === steps.length) return null;
  const next = steps.findIndex((s) => !s.done);

  return (
    <section className="bg-white border border-black/10 rounded-xl p-5 sm:p-7">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-heading text-lg font-semibold">Deja lista tu tienda</h2>
        <p className="text-sm text-black/60 shrink-0">
          {done} de {steps.length}
        </p>
      </div>
      <div className="h-1.5 bg-black/10 rounded-full mt-3 overflow-hidden">
        <div className="h-full bg-bizly-green" style={{ width: `${(done / steps.length) * 100}%` }} />
      </div>
      <ol className="mt-4">
        {steps.map((s, i) => (
          <li key={s.label} className={`flex items-center gap-4 py-3 ${i ? 'border-t border-black/[0.07]' : ''}`}>
            <span
              aria-hidden
              className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-xs font-bold ${
                s.done ? 'bg-bizly-green text-white' : 'border-2 border-black/20'
              }`}
            >
              {s.done && '✓'}
            </span>
            <div className="flex-1 min-w-0">
              <p className={s.done ? 'text-black/50' : 'font-medium'}>
                {s.label}
                {s.done && <span className="sr-only"> (listo)</span>}
              </p>
              {i === next && <p className="text-sm text-black/60">{s.hint}</p>}
            </div>
            {!s.done && (
              <Link
                to={s.to}
                aria-label={s.label}
                className={`shrink-0 px-4 py-2 rounded-lg text-sm font-semibold ${
                  i === next ? 'bg-bizly-green text-white' : 'border border-black/15'
                }`}
              >
                {i === next ? 'Empezar' : 'Ir'}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
