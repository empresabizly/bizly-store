import { ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { track } from '../growth/metrics';
import { PAGES } from './pages';

/** Botón de "crear mi tienda". Un solo lugar para que todos digan y midan lo mismo. */
export function CreateButton({ to = '/registro', children = 'Crear mi tienda gratis', tone = 'lime', className = '' }: { to?: string; children?: ReactNode; tone?: 'lime' | 'dark' | 'line'; className?: string }) {
  const look = {
    lime: 'bg-bizly-lime text-bizly-dark hover:bg-white',
    dark: 'bg-bizly-dark text-white hover:bg-black',
    line: 'border-2 border-current hover:bg-black/5',
  }[tone];
  return (
    <Link to={to} onClick={() => track('clic_crear')} className={`inline-flex items-center justify-center min-h-[52px] px-7 py-3 rounded-lg font-heading font-semibold text-center transition-colors ${look} ${className}`}>
      {children}
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="bg-bizly-dark text-white">
      <nav aria-label="Principal" className="max-w-6xl mx-auto flex items-center justify-between gap-4 px-5 sm:px-6 py-4">
        <Link to="/" aria-label="Bizly Store, inicio">
          <img src="/logo.png" alt="Bizly Store" width={88} height={40} className="h-10 w-auto" />
        </Link>
        <div className="flex items-center gap-5 lg:gap-8 text-[15px]">
          <a href="/#ejemplos" className="hidden md:block hover:text-bizly-lime">Ejemplos</a>
          <a href="/#planes" className="hidden md:block hover:text-bizly-lime">Planes</a>
          <a href="/#preguntas" className="hidden md:block hover:text-bizly-lime">Preguntas</a>
          <Link to="/login" className="py-2 font-medium hover:text-bizly-lime">Iniciar sesión</Link>
          <span className="hidden sm:block">
            <CreateButton className="!min-h-[44px] !px-5 !py-2 text-[15px]">Crear mi tienda</CreateButton>
          </span>
        </div>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-bizly-dark text-white/75">
      <div className="max-w-6xl mx-auto px-5 sm:px-6 py-12 grid sm:grid-cols-[1.4fr_1fr_1fr] gap-10 text-[15px]">
        <div>
          <img src="/logo.png" alt="" width={88} height={40} loading="lazy" className="h-10 w-auto" />
          <p className="mt-4 max-w-xs">Tiendas en línea para negocios pequeños, hechas en Guadalajara por Bizly Studio.</p>
        </div>
        <nav aria-label="Guías">
          <h2 className="font-heading font-semibold text-white mb-2">Guías</h2>
          {PAGES.map((p) => (
            <Link key={p.slug} to={`/${p.slug}`} className="block py-1.5 hover:text-white">{p.link}</Link>
          ))}
        </nav>
        <nav aria-label="Legal">
          <h2 className="font-heading font-semibold text-white mb-2">Bizly Store</h2>
          <a href="/#planes" className="block py-1.5 hover:text-white">Planes</a>
          <Link to="/app" className="block py-1.5 hover:text-white">Instalar la app</Link>
          <Link to="/login" className="block py-1.5 hover:text-white">Iniciar sesión</Link>
          <Link to="/privacidad" className="block py-1.5 hover:text-white">Privacidad</Link>
          <Link to="/terminos" className="block py-1.5 hover:text-white">Términos</Link>
          <Link to="/devoluciones" className="block py-1.5 hover:text-white">Devoluciones</Link>
        </nav>
      </div>
    </footer>
  );
}

export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="border-t-2 border-bizly-ink">
      {items.map((f) => (
        <details key={f.q} className="group border-b border-black/15">
          <summary className="flex items-center justify-between gap-6 py-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden font-heading font-semibold text-lg">
            {f.q}
            <svg aria-hidden viewBox="0 0 20 20" className="w-5 h-5 shrink-0 transition-transform group-open:rotate-45" stroke="currentColor" strokeWidth="2.2">
              <path d="M10 3v14M3 10h14" />
            </svg>
          </summary>
          <p className="pb-6 -mt-1 text-black/70 leading-relaxed max-w-2xl">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

/** Una tienda de ejemplo dentro de un teléfono. `moves` la recorre despacio. */
export function Phone({ demo, alt, moves, eager, className = '' }: { demo: string; alt: string; moves?: boolean; eager?: boolean; className?: string }) {
  return (
    <div className={`rounded-[2.1rem] bg-black p-[7px] ring-1 ring-white/20 shadow-[0_24px_60px_-18px_rgba(0,0,0,.55)] ${className}`}>
      <div className="relative rounded-[1.7rem] overflow-hidden aspect-[390/800] bg-white">
        <img
          src={`/demos/larga-${demo}.webp`}
          alt={alt}
          width={468}
          height={2400}
          loading={eager ? 'eager' : 'lazy'}
          className={`absolute inset-x-0 top-0 w-full h-auto ${moves ? 'bz-recorre' : ''}`}
        />
      </div>
    </div>
  );
}

/** En celular, el botón principal queda a la mano después de la portada y se quita al llegar al último. */
export function StickyCreate() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const zones = document.querySelectorAll('[data-crear]');
    if (!zones.length || !('IntersectionObserver' in window)) return;
    const seen = new Set<Element>();
    const o = new IntersectionObserver((list) => {
      list.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
      setShow(seen.size === 0);
    });
    zones.forEach((z) => o.observe(z));
    return () => o.disconnect();
  }, []);
  return (
    <div className={`sm:hidden fixed inset-x-0 bottom-0 z-30 bg-bizly-dark px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] transition-transform duration-200 ${show ? '' : 'translate-y-full invisible'}`}>
      <CreateButton className="w-full" />
    </div>
  );
}
