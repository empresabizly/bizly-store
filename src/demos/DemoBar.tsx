import { Link } from 'react-router-dom';
import { track } from '../growth/metrics';
import type { Demo } from './data';

/** Barra fija de las tiendas de ejemplo: dice qué son y lleva al registro con ese diseño. */
export default function DemoBar({ demo }: { demo: Demo }) {
  return (
    <>
      <div aria-hidden className="h-24" />
      <aside className="fixed inset-x-0 bottom-0 z-20 bg-bizly-dark text-white font-body" style={{ fontFamily: 'Inter, sans-serif' }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <Link to="/#ejemplos" className="text-sm leading-snug text-white/80">
            Tienda de ejemplo
            <span className="block text-white underline underline-offset-4">Ver las otras</span>
          </Link>
          <Link
            to={`/registro?diseno=${demo.key}`}
            onClick={() => track('clic_crear')}
            className="shrink-0 px-5 py-3 rounded-lg bg-bizly-lime text-bizly-dark text-sm sm:text-base font-semibold"
          >
            Quiero una tienda como esta
          </Link>
        </div>
      </aside>
    </>
  );
}
