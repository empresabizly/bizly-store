import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Business, StoreDesign } from '../types';
import { StoreTheme } from '../config/storeTemplates';
import { waLink } from '../utils/whatsapp';
import { Icon, Photo, accentStyle, sized } from './ui';
import { categoryLink } from './StoreNav';

export function Section({
  title,
  theme,
  more,
  children,
}: {
  title: string;
  theme: StoreTheme;
  more?: { label: string; to: string };
  children: ReactNode;
}) {
  const centered = theme.key === 'elegante';
  return (
    <section className="st-wrap pt-16 lg:pt-24">
      <div className={`flex items-end gap-6 mb-7 lg:mb-10 ${centered ? 'flex-col !items-center gap-3 text-center' : 'justify-between'}`}>
        <h2 className={`text-3xl lg:text-4xl leading-tight text-balance ${theme.sectionHeaderWeightClass}`}>{title}</h2>
        {more && (
          <Link to={more.to} className="text-[15px] font-medium underline underline-offset-4 shrink-0">
            {more.label}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/** Compra por categoría: cada tema la acomoda distinto. */
export function Collections({ items, base, theme }: { items: { name: string; image?: string }[]; base: string; theme: StoreTheme }) {
  const below = theme.key === 'elegante';
  const list = items.slice(0, 6);
  const cols = { 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5', 6: 'lg:grid-cols-6' }[list.length];
  return (
    <div className={`grid grid-cols-2 gap-3 lg:gap-5 ${cols}`}>
      {list.map((c, i) => (
        <Link
          key={c.name}
          to={categoryLink(base, c.name)}
          className={`group block ${list.length % 2 && i === 0 ? 'col-span-2 lg:col-span-1' : ''}`}
        >
          <div
            className={`relative overflow-hidden st-surface ${theme.cardRadiusClass} ${
              list.length % 2 && i === 0 ? 'aspect-[2/1] lg:aspect-[4/5]' : 'aspect-[4/5]'
            } ${list.length === 2 ? 'lg:!aspect-[16/10]' : ''}`}
          >
            <div className="w-full h-full lg:group-hover:scale-[1.03] transition-transform duration-500 motion-reduce:transition-none">
              <Photo src={c.image} name={c.name} width={900} />
            </div>
            {!below && (
              <>
                {c.image && <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent to-60%" />}
                <span
                  className={`absolute left-5 right-5 bottom-4 font-heading leading-tight ${c.image ? 'text-white' : ''} ${
                    theme.key === 'audaz' ? 'text-2xl lg:text-3xl font-black' : 'text-xl lg:text-2xl font-bold'
                  }`}
                >
                  {c.name}
                </span>
              </>
            )}
          </div>
          {below && <span className="block text-center font-heading text-xl mt-4">{c.name}</span>}
        </Link>
      ))}
    </div>
  );
}

export function StoreBanner({ banner, to, theme }: { banner: NonNullable<StoreDesign['banner']>; to: string; theme: StoreTheme }) {
  const image = banner.imageUrl;
  return (
    <section className="mt-16 lg:mt-24 relative overflow-hidden" style={image ? { color: '#fff', backgroundColor: '#16171B' } : accentStyle}>
      {image && (
        <>
          <img src={sized(image, 1920)} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/45" />
        </>
      )}
      <div className={`relative st-wrap py-20 lg:py-36 ${theme.key === 'elegante' ? 'text-center' : ''}`}>
        {banner.title && <h2 className={`text-4xl lg:text-6xl leading-[1.04] text-balance ${theme.headingWeightClass}`}>{banner.title}</h2>}
        {banner.text && <p className="mt-4 text-base lg:text-xl opacity-90">{banner.text}</p>}
        {banner.button && (
          <Link
            to={to}
            className="st-button px-8 py-4 mt-8"
            style={image ? { backgroundColor: '#fff', color: '#16171B' } : { backgroundColor: 'var(--accent-on)', color: 'var(--accent)' }}
          >
            {banner.button}
          </Link>
        )}
      </div>
    </section>
  );
}

export function About({ business, image, theme }: { business: Business; image?: string; theme: StoreTheme }) {
  return (
    <section className="mt-16 lg:mt-24 st-surface">
      <div className={`grid ${image ? 'lg:grid-cols-2' : ''}`}>
        {image && (
          <div className="relative min-h-[340px] lg:min-h-[520px]">
            <img src={sized(image, 1200)} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
          </div>
        )}
        <div className={`flex flex-col justify-center px-5 sm:px-10 lg:px-20 py-14 lg:py-24 ${image ? '' : 'max-w-3xl mx-auto w-full'}`}>
          <h2 className={`text-3xl lg:text-4xl ${theme.sectionHeaderWeightClass}`}>Sobre {business.name}</h2>
          <p className="mt-5 text-base lg:text-lg leading-relaxed st-muted whitespace-pre-line max-w-prose">{business.aboutText}</p>
        </div>
      </div>
    </section>
  );
}

export function Gallery({ images, businessName, theme }: { images: { url: string; id: string }[]; businessName: string; theme: StoreTheme }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 lg:gap-3">
      {images.map((img, i) => (
        <img
          key={img.id}
          src={sized(img.url, 900)}
          alt={`${businessName}, foto ${i + 1}`}
          loading="lazy"
          className={`w-full aspect-square object-cover ${theme.key === 'elegante' ? '' : 'st-radius'}`}
        />
      ))}
    </div>
  );
}

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="max-w-3xl mx-auto border-t st-line">
      {items.map((item, i) => (
        <details key={i} className="group border-b st-line">
          <summary className="list-none cursor-pointer py-5 flex items-center justify-between gap-4 text-lg font-medium">
            {item.q}
            <span className="shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none">
              <Icon name="down" size={20} />
            </span>
          </summary>
          <p className="pb-6 st-muted leading-relaxed whitespace-pre-line max-w-prose">{item.a}</p>
        </details>
      ))}
    </div>
  );
}

export function StoreFooter({
  business,
  base,
  categories,
  allLabel,
  showBranding,
}: {
  business: Business;
  base: string;
  categories: string[];
  allLabel: string;
  showBranding: boolean;
}) {
  const { instagram, facebook } = business.socialLinks || {};
  const column = 'space-y-3 text-[15px] st-muted';
  return (
    <footer className="mt-20 lg:mt-28 border-t st-line">
      <div className="st-wrap py-14 lg:py-20 grid gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div>
          <p className="font-heading text-2xl font-bold">{business.name}</p>
          {business.description && <p className="mt-3 text-[15px] st-muted max-w-xs">{business.description}</p>}
        </div>
        <div>
          <p className="font-semibold mb-4">Tienda</p>
          <ul className={column}>
            <li>
              <Link to={`${base}/?ver=todo`} className="st-link">
                {allLabel}
              </Link>
            </li>
            {categories.slice(0, 6).map((c) => (
              <li key={c}>
                <Link to={categoryLink(base, c)} className="st-link">
                  {c}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-semibold mb-4">Contacto</p>
          <ul className={column}>
            <li>
              <a href={waLink(business.whatsapp)} target="_blank" rel="noreferrer" className="st-link">
                WhatsApp
              </a>
            </li>
            {business.location && <li>{business.location}</li>}
            {business.schedule && <li>{business.schedule}</li>}
          </ul>
        </div>
        {(instagram || facebook) && (
          <div>
            <p className="font-semibold mb-4">Síguenos</p>
            <ul className={column}>
              {instagram && (
                <li>
                  <a
                    href={/^https:\/\//.test(instagram) ? instagram : `https://instagram.com/${instagram.replace('@', '').trim()}`}
                    target="_blank"
                    rel="noreferrer"
                    className="st-link"
                  >
                    Instagram
                  </a>
                </li>
              )}
              {facebook && (
                <li>
                  <a
                    href={/^https?:\/\//.test(facebook) ? facebook : `https://facebook.com/${facebook.replace('@', '').trim()}`}
                    target="_blank"
                    rel="noreferrer"
                    className="st-link"
                  >
                    Facebook
                  </a>
                </li>
              )}
            </ul>
          </div>
        )}
      </div>
      <div className="border-t st-line">
        <div className="st-wrap py-6 flex flex-col sm:flex-row justify-between gap-2 text-sm st-muted">
          <span>
            © {new Date().getFullYear()} {business.name}
          </span>
          {showBranding && (
            <Link to="/" className="underline underline-offset-4">
              Creado con Bizly Store
            </Link>
          )}
        </div>
      </div>
    </footer>
  );
}
