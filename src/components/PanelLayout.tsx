import { ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getPlanFeatures } from '../config/plans';
import { useIsAdmin } from '../utils/admin';
import RenewalBar from './RenewalBar';
import { useInstall } from '../utils/install';
import { storePath, storeUrl, withoutProtocol } from '../config/site';

export type PanelTab =
  | 'resumen' | 'pedidos' | 'productos' | 'categorias' | 'cupones' | 'estadisticas'
  | 'diseno' | 'enlace' | 'invitar' | 'plan' | 'configuracion' | 'ventas' | 'admin';

const ICONS: Record<PanelTab, ReactNode> = {
  resumen: <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />,
  pedidos: <path d="M5 8h14l1 13H4zM8.5 10.5V7a3.5 3.5 0 017 0v3.5" />,
  productos: <path d="M4 7.5L12 3l8 4.5v9L12 21l-8-4.5zM4 7.5l8 4.5 8-4.5M12 12v9" />,
  categorias: <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />,
  cupones: <path d="M3 7h18v3.5a1.5 1.5 0 000 3V17H3v-3.5a1.5 1.5 0 000-3zM14 7v10" />,
  estadisticas: <path d="M5 20v-8M12 20V4M19 20v-5" />,
  diseno: <path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" />,
  enlace: <path d="M10 14a4 4 0 005.7 0l3-3A4 4 0 0013 5.3l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" />,
  invitar: <path d="M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M18 8v6M15 11h6" />,
  plan: <path d="M3 6h18v12H3zM3 10h18" />,
  ventas: <path d="M4 19h16M6 15l4-4 3 3 6-7M15 7h4v4" />,
  admin: <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" />,
  configuracion: <path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4" />,
};

const GROUPS: { title?: string; tabs: { key: PanelTab; label: string; to: string }[] }[] = [
  {
    tabs: [
      { key: 'resumen', label: 'Inicio', to: '/dashboard' },
      { key: 'pedidos', label: 'Pedidos', to: '/dashboard/pedidos' },
      { key: 'productos', label: 'Productos', to: '/dashboard/productos' },
      { key: 'categorias', label: 'Categorías', to: '/dashboard/categorias' },
      { key: 'cupones', label: 'Cupones', to: '/dashboard/cupones' },
      { key: 'estadisticas', label: 'Estadísticas', to: '/dashboard/estadisticas' },
    ],
  },
  {
    title: 'Tu tienda en línea',
    tabs: [
      { key: 'diseno', label: 'Diseño', to: '/dashboard/diseno' },
      { key: 'enlace', label: 'Enlace y dominio', to: '/dashboard/enlace' },
    ],
  },
  {
    title: 'Tu cuenta',
    tabs: [
      { key: 'plan', label: 'Mi plan', to: '/dashboard/plan' },
      { key: 'invitar', label: 'Invitar negocios', to: '/dashboard/invitar' },
      { key: 'configuracion', label: 'Configuración', to: '/dashboard/configuracion' },
    ],
  },
];

// Solo aparece para el administrador de Bizly Store.
const OWNER_GROUP: (typeof GROUPS)[number] = {
  title: 'Bizly Store (solo tú)',
  tabs: [
    { key: 'ventas', label: 'Ventas de planes', to: '/dashboard/ventas' },
    { key: 'admin', label: 'Administrar', to: '/dashboard/admin' },
  ],
};

/** Marco del panel del dueño: menú a la izquierda en computadora, desplegable en celular. */
export default function PanelLayout({ active, children }: { active: PanelTab; children: ReactNode }) {
  const { business, logout } = useAuth();
  const app = useInstall();
  const isAdmin = useIsAdmin(business?.ownerId);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);

  if (!business) return null;

  const identity = (
    <span className="flex items-center gap-3 min-w-0">
      {business.logoUrl ? (
        <img src={business.logoUrl} alt="" className="w-9 h-9 rounded-lg object-cover shrink-0 bg-white" />
      ) : (
        <span className="w-9 h-9 rounded-lg shrink-0 bg-bizly-green text-white flex items-center justify-center font-heading font-bold">
          {business.name.charAt(0).toUpperCase()}
        </span>
      )}
      <span className="min-w-0">
        <span className="block font-heading font-semibold text-[15px] leading-tight truncate">{business.name}</span>
        <span className="block text-xs text-white/60">Plan {getPlanFeatures(business).label}</span>
      </span>
    </span>
  );

  const menu = (
    <div className="h-full flex flex-col bg-bizly-dark text-white">
      <div className="px-5 pt-6 pb-4">{identity}</div>
      <nav aria-label="Panel" className="flex-1 overflow-y-auto px-3 pb-4">
        {(isAdmin ? [...GROUPS, OWNER_GROUP] : GROUPS).map((g, i) => (
          <div key={i} className={i ? 'mt-6' : ''}>
            {g.title && <p className="px-3 mb-1.5 text-xs text-white/50">{g.title}</p>}
            {g.tabs.map((t) => (
              <Link
                key={t.key}
                to={t.to}
                onClick={() => setOpen(false)}
                aria-current={active === t.key ? 'page' : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-[15px] ${
                  active === t.key ? 'bg-white/[0.14] font-semibold' : 'text-white/75 hover:bg-white/[0.07] hover:text-white'
                }`}
              >
                <svg aria-hidden width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  {ICONS[t.key]}
                </svg>
                {t.label}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <div className="px-6 py-5 border-t border-white/10 text-sm space-y-4">
        {app && !app.installed && (
          <Link to="/app" className="flex items-center gap-3 text-[15px] font-semibold text-bizly-lime">
            <img src="/icon-app-192.png" alt="" width={28} height={28} className="w-7 h-7 rounded-md ring-1 ring-white/25" />
            Instalar la app
          </Link>
        )}
        <button onClick={logout} className="text-white/70 hover:text-white">
          Cerrar sesión
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F5F4] lg:pl-64">
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 z-30">{menu}</aside>

      <header className="sticky top-0 z-20 h-16 bg-white border-b border-black/10 flex items-center justify-between gap-3 px-4 sm:px-8">
        <button
          onClick={() => setOpen(true)}
          aria-label="Abrir menú"
          className="lg:hidden w-11 h-11 -ml-2 flex items-center justify-center shrink-0"
        >
          <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
        <Link to="/dashboard/enlace" className="flex-1 min-w-0 truncate text-sm text-black/60 hover:text-black">
          {withoutProtocol(storeUrl(business))}
        </Link>
        <a
          href={storePath(business.slug)}
          target="_blank"
          rel="noreferrer"
          className="shrink-0 px-4 py-2 rounded-lg border border-black/15 text-sm font-semibold hover:bg-black/[0.03]"
        >
          Ver mi tienda
        </a>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div role="dialog" aria-modal="true" aria-label="Menú del panel" className="relative w-72 max-w-[85%] h-dvh">
            {menu}
          </div>
        </div>
      )}

      <RenewalBar business={business} />
      {children}
    </div>
  );
}
