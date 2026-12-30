import { CSSProperties, FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toneVars } from '../config/studio';
import { waLink } from '../utils/whatsapp';
import { useStore } from './StoreContext';
import { Icon, accentStyle, sized } from './ui';

interface Props {
  cartCount: number;
  favoriteCount: number;
  onCart: () => void;
  onSearch: (text: string) => void;
}

export function categoryLink(base: string, category: string) {
  return `${base}/?categoria=${encodeURIComponent(category)}`;
}

/** Menú de la tienda en cinco composiciones; en celular todas llevan menú desplegable. */
export default function StoreNav({ cartCount, favoriteCount, onCart, onSearch }: Props) {
  const { business, base, recipe, allLabel, isFood, engine, categories: info } = useStore();
  const { layout, tone } = recipe.nav;
  const categories = info.map((c) => c.name);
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

  const iconButton = 'relative w-11 h-11 flex items-center justify-center';
  const brandColor = business.primaryColor || '#2E8B00';

  const brand = (size: string) => (
    <Link to={base || '/'} className="flex items-center gap-3 min-w-0">
      {business.logoUrl && (
        <img src={sized(business.logoUrl, 120)} alt="" className="w-9 h-9 lg:w-11 lg:h-11 rounded-full object-cover shrink-0" />
      )}
      <span className={`font-heading leading-normal truncate max-w-[42vw] lg:max-w-md ${size}`} style={{ fontWeight: 'var(--title-weight)' } as CSSProperties}>
        {business.name}
      </span>
    </Link>
  );
  const links = (max: number) => (
    <>
      <Link to={`${base}/?ver=todo`} className="st-link">
        {allLabel}
      </Link>
      {categories.slice(0, max).map((c) => (
        <Link key={c} to={categoryLink(base, c)} className="st-link whitespace-nowrap">
          {c}
        </Link>
      ))}
      <a href={waLink(business.whatsapp)} target="_blank" rel="noreferrer" className="st-link">
        Contacto
      </a>
    </>
  );
  const menuButton = (className = '') => (
    <button aria-label="Abrir menú" onClick={() => setMenu(true)} className={`${iconButton} ${className}`}>
      <Icon name="menu" />
    </button>
  );
  const searchButton = (className = '') => (
    <button aria-label="Buscar" onClick={() => setSearching((s) => !s)} className={`${iconButton} ${className}`}>
      <Icon name="search" />
    </button>
  );
  const actions = (
    <>
      <Link to={`${base}/?ver=favoritos`} aria-label={`Favoritos, ${favoriteCount}`} className={iconButton}>
        <Icon name="heart" filled={favoriteCount > 0} />
      </Link>
      <button aria-label={`Carrito, ${cartCount} productos`} onClick={onCart} className={iconButton}>
        <Icon name="bag" />
        {cartCount > 0 && (
          <span className="absolute top-0.5 right-0 min-w-5 h-5 px-1 rounded-full text-xs font-semibold flex items-center justify-center" style={accentStyle}>
            {cartCount}
          </span>
        )}
      </button>
    </>
  );

  const always = layout === 'minimo'; // el menú va escondido también en computadora
  return (
    <nav
      aria-label="Principal"
      className="sticky top-0 z-30 st-tone border-b st-line"
      style={tone !== 'base' ? (toneVars(recipe.style, brandColor, tone) as CSSProperties) : undefined}
    >
      <div
        className={`st-wrap h-16 grid grid-cols-[1fr_auto_1fr] items-center gap-2 ${
          layout === 'centrado' ? 'lg:h-24' : always ? 'lg:h-20' : 'lg:h-20 lg:grid-cols-[auto_1fr_auto] lg:gap-10'
        }`}
      >
        <div className={`flex -ml-3 ${always || layout === 'centrado' ? '' : 'lg:hidden'}`}>
          {menuButton(always ? '' : 'lg:hidden')}
          {searchButton()}
        </div>

        {brand(layout === 'centrado' ? 'text-lg lg:text-4xl' : always ? 'text-lg lg:text-3xl' : 'text-lg lg:text-2xl')}

        {!always && layout !== 'centrado' && (
          <div className={`hidden lg:flex items-center gap-8 text-[15px] ${layout === 'barra' ? 'justify-end' : ''}`}>
            {layout === 'categorias' ? (
              <form onSubmit={submit} role="search" className="flex items-center gap-3 w-full max-w-xl h-12 px-5 st-surface" style={{ borderRadius: 'var(--radius)' }}>
                <Icon name="search" size={18} />
                <input
                  type="search"
                  aria-label="Buscar en la tienda"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="¿Qué estás buscando?"
                  className="flex-1 min-w-0 bg-transparent focus:outline-none"
                />
              </form>
            ) : (
              links(layout === 'barra' ? 3 : 4)
            )}
          </div>
        )}

        <div className="flex items-center justify-end -mr-3">
          {layout !== 'categorias' && layout !== 'centrado' && !always && searchButton('hidden lg:flex')}
          {actions}
          {layout === 'barra' && (
            <span className="hidden lg:block mx-3">
              <a href={waLink(business.whatsapp)} target="_blank" rel="noreferrer" className="st-button px-6 py-3 text-[15px]" style={accentStyle}>
                {isFood ? 'Pedir' : engine.key === 'business' ? 'Contactar' : 'Escríbenos'}
              </a>
            </span>
          )}
        </div>
      </div>

      {layout === 'centrado' && <div className="hidden lg:flex justify-center gap-10 pb-5 text-[15px]">{links(5)}</div>}
      {layout === 'categorias' && categories.length > 1 && (
        <div className="st-wrap st-rail gap-6 lg:gap-9 pb-3.5 text-[15px] font-medium whitespace-nowrap">
          <Link to={`${base}/?ver=todo`} className="st-link">
            {allLabel}
          </Link>
          {categories.map((c) => (
            <Link key={c} to={categoryLink(base, c)} className="st-link">
              {c}
            </Link>
          ))}
        </div>
      )}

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
        <div className={`fixed inset-0 z-50 ${always ? '' : 'lg:hidden'}`}>
          <div className="absolute inset-0 bg-black/50" onClick={() => setMenu(false)} />
          <div role="dialog" aria-modal="true" aria-label="Menú" className="st-tone relative h-dvh w-[85%] max-w-sm p-6 overflow-y-auto">
            <button aria-label="Cerrar menú" onClick={() => setMenu(false)} className={`${iconButton} -ml-3 -mt-3`}>
              <Icon name="close" />
            </button>
            <div className="mt-6 flex flex-col">
              {[
                { label: allLabel, to: `${base}/?ver=todo` },
                ...categories.map((c) => ({ label: c, to: categoryLink(base, c) })),
                { label: 'Favoritos', to: `${base}/?ver=favoritos` },
              ].map((l) => (
                <Link key={l.to} to={l.to} onClick={() => setMenu(false)} className="st-h3 !text-2xl py-3 border-b st-line">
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
