import { Link } from 'react-router-dom';

interface DashboardNavProps {
  active: 'resumen' | 'productos' | 'categorias' | 'cupones' | 'pedidos' | 'estadisticas' | 'diseno' | 'plan' | 'configuracion';
}

const TABS: { key: DashboardNavProps['active']; label: string; to: string }[] = [
  { key: 'resumen', label: '📊 Resumen', to: '/dashboard' },
  { key: 'productos', label: '📦 Productos', to: '/dashboard/productos' },
  { key: 'diseno', label: '🎨 Diseño', to: '/dashboard/diseno' },
  { key: 'categorias', label: '🏷️ Categorías', to: '/dashboard/categorias' },
  { key: 'cupones', label: '🎟️ Cupones', to: '/dashboard/cupones' },
  { key: 'pedidos', label: '🛒 Pedidos', to: '/dashboard/pedidos' },
  { key: 'estadisticas', label: '📈 Estadísticas', to: '/dashboard/estadisticas' },
  { key: 'plan', label: '💳 Mi plan', to: '/dashboard/plan' },
  { key: 'configuracion', label: '⚙️ Configuración', to: '/dashboard/configuracion' },
];

export default function DashboardNav({ active }: DashboardNavProps) {
  return (
    <div className="bg-white border-b">
      <div className="max-w-6xl mx-auto px-2 sm:px-6 flex overflow-x-auto no-scrollbar">
        {TABS.map((tab) => (
          <Link
            key={tab.key}
            // En celular el menú se desliza: que siempre se vea la pestaña actual.
            ref={active === tab.key ? (el) => el?.scrollIntoView({ block: 'nearest', inline: 'center' }) : undefined}
            to={tab.to}
            className={`px-3 py-3 text-sm font-medium border-b-2 whitespace-nowrap ${
              active === tab.key
                ? 'border-bizly-green text-bizly-dark'
                : 'border-transparent text-black/40'
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
