import { Link } from 'react-router-dom';
import { StudioSection } from '../../types';
import { CategoryInfo, useStore } from '../StoreContext';
import { categoryLink } from '../StoreNav';
import { Icon, Photo } from '../ui';
import { Head, Missing, Shell } from './Shell';

export default function Categories({ s }: { s: StudioSection }) {
  const { categories, base, engine } = useStore();
  const title = engine.collectionsLabel;
  if (categories.length < 2) {
    return <Missing s={s} label={s.title || title} text="Aparece cuando tus productos tengan 2 categorías o más." />;
  }
  const Layout = LAYOUTS[s.layout] || Tiles;
  return (
    <Shell s={s} className={s.layout === 'etiquetas' ? '!py-6 lg:!py-8' : ''}>
      <div className="st-wrap">
        {(s.layout !== 'etiquetas' || s.title) && <Head s={s} title={title} />}
        <Layout items={categories} base={base} />
      </div>
    </Shell>
  );
}

type P = { items: CategoryInfo[]; base: string };
const products = (n: number) => `${n} ${n === 1 ? 'producto' : 'productos'}`;

function Tiles({ items, base }: P) {
  const list = items.slice(0, 6);
  const odd = list.length % 2 === 1;
  const cols = { 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-6', 6: 'lg:grid-cols-3' }[list.length];
  return (
    <div className={`grid grid-cols-2 gap-3 lg:gap-5 ${cols}`}>
      {list.map((c, i) => (
        <Link
          key={c.name}
          to={categoryLink(base, c.name)}
          className={`group relative block overflow-hidden st-surface st-corner ${odd && i === 0 ? 'col-span-2 aspect-[2/1]' : 'aspect-[4/5]'} ${
            list.length === 5 ? (i < 2 ? 'lg:col-span-3 lg:!aspect-[16/10]' : 'lg:col-span-2 lg:!aspect-[4/3]') : 'lg:col-span-1'
          } ${list.length === 2 || list.length === 6 ? 'lg:!aspect-[16/11]' : list.length === 3 ? 'lg:!aspect-[4/5]' : ''}`}
        >
          <Photo src={c.image} name={c.name} width={900} />
          {c.image && <span className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent to-60%" />}
          <span className={`absolute left-5 right-5 bottom-4 st-h3 ${c.image ? 'text-white' : ''}`}>{c.name}</span>
        </Link>
      ))}
    </div>
  );
}

/** Moda: tres alturas distintas y el nombre fuera de la foto. */
function Uneven({ items, base }: P) {
  const list = items.slice(0, 6);
  const shape = ['aspect-[3/4]', 'aspect-square', 'aspect-[4/5]'];
  const drop = ['', 'lg:mt-32', 'lg:mt-12'];
  return (
    <div className={`st-rail lg:!grid ${list.length === 4 ? 'lg:grid-cols-4' : list.length === 2 ? 'lg:grid-cols-2' : 'lg:grid-cols-3'} gap-3 lg:gap-x-10 lg:gap-y-16 -mx-5 px-5 lg:mx-0 lg:px-0 scroll-pl-5`}>
      {list.map((c, i) => (
        <Link key={c.name} to={categoryLink(base, c.name)} className={`group block w-[70vw] sm:w-[320px] lg:w-auto ${drop[i % 3]}`}>
          <span className={`block overflow-hidden st-surface st-corner aspect-[3/4] ${shape[i % 3].replace('aspect', 'lg:aspect')}`}>
            <Photo src={c.image} name={c.name} width={900} />
          </span>
          <span className="flex items-baseline justify-between gap-3 mt-4">
            <span className="st-h3 group-hover:underline underline-offset-4">{c.name}</span>
            <span className="text-sm st-muted shrink-0">{products(c.count)}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

function Circles({ items, base }: P) {
  return (
    <div className="st-rail gap-5 lg:gap-9 -mx-5 px-5 scroll-pl-5 sm:-mx-8 sm:px-8 sm:scroll-pl-8 lg:mx-0 lg:px-0 lg:flex-wrap lg:justify-start">
      {items.map((c) => (
        <Link key={c.name} to={categoryLink(base, c.name)} className="group block w-24 sm:w-32 lg:w-40 text-center">
          <span className="block aspect-square rounded-full overflow-hidden st-surface">
            <Photo src={c.image} name={c.name} width={360} />
          </span>
          <span className="block mt-3 font-semibold leading-tight group-hover:underline underline-offset-4">{c.name}</span>
        </Link>
      ))}
    </div>
  );
}

/** Los nombres son el diseño; la foto asoma al pasar el cursor. */
function BigList({ items, base }: P) {
  return (
    <ul className="border-b st-line">
      {items.slice(0, 8).map((c) => (
        <li key={c.name} className="border-t st-line">
          <Link to={categoryLink(base, c.name)} className="group relative flex items-center justify-between gap-6 py-4 lg:py-6">
            <span className="st-h2 lg:group-hover:translate-x-4 transition-transform duration-300 motion-reduce:transition-none">{c.name}</span>
            <span className="flex items-center gap-6 shrink-0">
              {c.image && (
                <span className="hidden lg:block w-40 h-24 -my-3 overflow-hidden opacity-0 group-hover:opacity-100 transition-opacity motion-reduce:transition-none">
                  <Photo src={c.image} name="" width={400} />
                </span>
              )}
              <span className="text-sm st-muted">{products(c.count)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Empresa: índice compacto para llegar directo. */
function Index({ items, base }: P) {
  return (
    <ul className={`grid sm:grid-cols-2 gap-px border st-line st-corner overflow-hidden ${items.length % 3 === 0 ? 'lg:grid-cols-3' : items.length % 4 === 0 ? 'lg:grid-cols-4' : ''}`} style={{ backgroundColor: 'var(--line)' }}>
      {items.map((c, i) => (
        <li key={c.name} className={`st-bg ${items.length % 2 && i === items.length - 1 && items.length % 3 ? 'sm:col-span-2' : ''}`}>
          <Link to={categoryLink(base, c.name)} className="flex items-center gap-4 p-4 lg:p-5 hover:bg-[var(--surface)]">
            <span className="w-14 h-14 shrink-0 st-corner overflow-hidden st-surface [&>span]:!text-2xl">
              <Photo src={c.image} name={c.name} width={160} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block font-semibold">{c.name}</span>
              <span className="block text-sm st-muted">{products(c.count)}</span>
            </span>
            <Icon name="next" size={18} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Chips({ items, base }: P) {
  return (
    <div className="flex flex-wrap gap-2 lg:gap-3">
      {items.map((c) => (
        <Link key={c.name} to={categoryLink(base, c.name)} className="st-button st-button-outline px-5 py-2.5 lg:px-7 lg:py-3.5">
          {c.name}
        </Link>
      ))}
    </div>
  );
}

const LAYOUTS: Record<string, (p: P) => JSX.Element> = {
  mosaico: Tiles, asimetrico: Uneven, circulos: Circles, lista: BigList, indice: Index, etiquetas: Chips,
};
