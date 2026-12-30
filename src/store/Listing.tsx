import { Link } from 'react-router-dom';
import { Product } from '../types';
import { ProductList } from './sections/Products';
import { useStore } from './StoreContext';
import { categoryLink } from './StoreNav';

export type Sort = 'relevancia' | 'nuevo' | 'precio_asc' | 'precio_desc';

interface Props {
  results: Product[];
  title: string;
  activeCategory: string | null;
  emptyText: string;
  showCategories: boolean;
  sort: Sort;
  onSort: (s: Sort) => void;
}

/** Catálogo completo, por categoría o búsqueda, con el mismo acomodo que usa la tienda. */
export default function Listing({ results, title, activeCategory, emptyText, showCategories, sort, onSort }: Props) {
  const { base, categories, recipe, engine } = useStore();
  // Carta y lista conservan su forma; los acomodos de portada no sirven para listas largas.
  const main = recipe.sections.find((s) => s.type === 'productos' && (s.source || 'todos') === 'todos');
  const layout =
    main?.layout === 'lista' ? 'lista' : (main?.layout === 'menu' || engine.key === 'restaurant') && sort === 'relevancia' ? 'menu' : 'cuadricula';
  return (
    <div className="st-wrap pt-10 lg:pt-16 pb-16 lg:pb-24">
      <h1 className="st-h1">{title}</h1>
      {categories.length > 1 && showCategories && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar mt-7 -mx-5 px-5 sm:mx-0 sm:px-0">
          {[
            { label: 'Todo', to: `${base}/?ver=todo`, on: !activeCategory },
            ...categories.map((c) => ({ label: c.name, to: categoryLink(base, c.name), on: activeCategory === c.name })),
          ].map((c) => (
            <Link
              key={c.to}
              to={c.to}
              aria-current={c.on ? 'page' : undefined}
              className="shrink-0 px-5 py-2.5 border text-sm font-medium st-radius"
              style={
                c.on ? { backgroundColor: 'var(--ink)', color: 'var(--store-bg)', borderColor: 'var(--ink)' } : { borderColor: 'var(--line)' }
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
          onChange={(e) => onSort(e.target.value as Sort)}
          className="st-input font-medium py-1 pr-1 cursor-pointer"
        >
          <option value="relevancia">Recomendados</option>
          <option value="nuevo">Más nuevos</option>
          <option value="precio_asc">Precio: menor a mayor</option>
          <option value="precio_desc">Precio: mayor a menor</option>
        </select>
      </div>
      {results.length > 0 ? (
        <ProductList list={results} layout={layout} columns={main?.columns || (recipe.card === 'ficha' || recipe.card === 'boutique' ? 3 : 4)} />
      ) : (
        <div className="py-20 text-center">
          <p className="text-lg">{emptyText}</p>
          <Link to={`${base}/?ver=todo`} className="st-button st-cta mt-7">
            Ver todos los productos
          </Link>
        </div>
      )}
    </div>
  );
}
