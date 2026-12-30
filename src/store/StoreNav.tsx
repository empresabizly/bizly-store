import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Business } from '../types';
import { waLink } from '../utils/whatsapp';
import { Icon, sized } from './ui';

interface Props {
  business: Business;
  base: string; // /tienda/mi-negocio
  categories: string[];
  allLabel: string;
  cartCount: number;
  favoriteCount: number;
  onCart: () => void;
  onSearch: (text: string) => void;
}

export function categoryLink(base: string, category: string) {
  return `${base}/?categoria=${encodeURIComponent(category)}`;
}

export default function StoreNav({ business, base, categories, allLabel, cartCount, favoriteCount, onCart, onSearch }: Props) {
  const [menu, setMenu] = useState(false);
  const [searching, setSearching] = useState(false);
  const [text, setText] = useState('');

  useEffect(() => {
    if (!menu) return;
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [menu]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    onSearch(text.trim());
    setSearching(false);
    setMenu(false);
  }

  const shown = categories.slice(0, 4);
  const iconButton = 'relative w-11 h-11 flex items-center justify-center';

  return (
    <nav aria-label="Principal" className="sticky top-0 z-30 st-bg border-b st-line">
      <div className="st-wrap h-16 lg:h-20 grid grid-cols-[1fr_auto_1fr] lg:grid-cols-[auto_1fr_auto] items-center gap-2 lg:gap-10">
        <div className="flex -ml-3 lg:hidden">
          <button aria-label="Abrir menú" onClick={() => setMenu(true)} className={iconButton}>
            <Icon name="menu" />
          </button>
          <button aria-label="Buscar" onClick={() => setSearching((s) => !s)} className={iconButton}>
            <Icon name="search" />
          </button>
        </div>

        <Link to={base || '/'} className="flex items-center gap-3 min-w-0">
          {business.logoUrl && (
            <img src={sized(business.logoUrl, 120)} alt="" className="w-9 h-9 lg:w-11 lg:h-11 rounded-full object-cover shrink-0" />
          )}
          <span className="font-heading font-bold text-lg lg:text-2xl truncate max-w-[42vw] lg:max-w-xs">{business.name}</span>
        </Link>

        <div className="hidden lg:flex items-center gap-8 text-[15px]">
          <Link to={`${base}/?ver=todo`} className="st-link">
            {allLabel}
          </Link>
          {shown.map((c) => (
            <Link key={c} to={categoryLink(base, c)} className="st-link whitespace-nowrap">
              {c}
            </Link>
          ))}
          <a href={waLink(business.whatsapp)} target="_blank" rel="noreferrer" className="st-link">
            Contacto
          </a>
        </div>

        <div className="flex justify-end -mr-3">
          <button aria-label="Buscar" onClick={() => setSearching((s) => !s)} className={`${iconButton} hidden lg:flex`}>
            <Icon name="search" />
          </button>
          <Link to={`${base}/?ver=favoritos`} aria-label={`Favoritos, ${favoriteCount}`} className={iconButton}>
            <Icon name="heart" filled={favoriteCount > 0} />
          </Link>
          <button aria-label={`Carrito, ${cartCount} productos`} onClick={onCart} className={iconButton}>
            <Icon name="bag" />
            {cartCount > 0 && (
              <span
                className="absolute top-0.5 right-0 min-w-5 h-5 px-1 rounded-full text-xs font-semibold flex items-center justify-center"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-on)' }}
              >
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {searching && (
        <form onSubmit={submit} role="search" className="border-t st-line">
          <div className="st-wrap flex items-center gap-3 h-16">
            <Icon name="search" />
            <input
              autoFocus
              type="search"
              aria-label="Buscar productos"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="¿Qué estás buscando?"
              className="flex-1 min-w-0 bg-transparent text-base focus:outline-none"
            />
            <button type="submit" className="text-sm font-semibold">
              Buscar
            </button>
          </div>
        </form>
      )}

      {menu && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMenu(false)} />
          <div role="dialog" aria-modal="true" aria-label="Menú" className="st-bg relative h-dvh w-[85%] max-w-sm p-6 overflow-y-auto">
            <button aria-label="Cerrar menú" onClick={() => setMenu(false)} className={`${iconButton} -ml-3 -mt-3`}>
              <Icon name="close" />
            </button>
            <div className="mt-6 flex flex-col">
              {[
                { label: allLabel, to: `${base}/?ver=todo` },
                ...categories.map((c) => ({ label: c, to: categoryLink(base, c) })),
                { label: 'Favoritos', to: `${base}/?ver=favoritos` },
              ].map((l) => (
                <Link key={l.to} to={l.to} onClick={() => setMenu(false)} className="font-heading text-2xl font-semibold py-3 border-b st-line">
                  {l.label}
                </Link>
              ))}
            </div>
            <div className="mt-8 space-y-2 text-sm st-muted">
              <a href={waLink(business.whatsapp)} target="_blank" rel="noreferrer" className="block underline underline-offset-4">
                Escribir por WhatsApp
              </a>
              {business.location && <p>{business.location}</p>}
              {business.schedule && <p>{business.schedule}</p>}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
