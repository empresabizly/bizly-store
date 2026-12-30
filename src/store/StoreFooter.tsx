import { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { toneVars } from '../config/studio';
import { waLink } from '../utils/whatsapp';
import { useStore } from './StoreContext';
import { categoryLink } from './StoreNav';

const social = (value: string | undefined, host: string) =>
  value && (/^https?:\/\//.test(value) ? value : `https://${host}/${value.replace('@', '').trim()}`);

export default function StoreFooter({ showBranding }: { showBranding: boolean }) {
  const { business, base, categories, allLabel, recipe } = useStore();
  const { layout, tone } = recipe.footer;
  const column = 'space-y-3 text-[15px] st-muted';
  const out = { target: '_blank', rel: 'noreferrer', className: 'st-link' };
  const contact = [
    { label: 'WhatsApp', to: waLink(business.whatsapp) },
    { label: 'Instagram', to: social(business.socialLinks?.instagram, 'instagram.com') },
    { label: 'Facebook', to: social(business.socialLinks?.facebook, 'facebook.com') },
  ].filter((c): c is { label: string; to: string } => !!c.to);

  return (
    <footer
      className="st-tone border-t st-line"
      style={tone !== 'base' ? (toneVars(recipe.style, business.primaryColor || '#2E8B00', tone) as CSSProperties) : undefined}
    >
      {layout === 'columnas' && (
        <div className="st-wrap py-14 lg:py-20 grid gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
          <div>
            <p className="st-h3 !text-2xl">{business.name}</p>
            {business.description && <p className="mt-3 text-[15px] st-muted max-w-sm">{business.description}</p>}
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
                <li key={c.name}>
                  <Link to={categoryLink(base, c.name)} className="st-link">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-semibold mb-4">Contacto</p>
            <ul className={column}>
              {contact.map((c) => (
                <li key={c.label}>
                  <a href={c.to} {...out}>
                    {c.label}
                  </a>
                </li>
              ))}
              {business.location && <li>{business.location}</li>}
              {business.schedule && <li>{business.schedule}</li>}
            </ul>
          </div>
        </div>
      )}

      {layout === 'centrado' && (
        <div className="st-wrap py-14 lg:py-20 flex flex-col items-center text-center">
          <p className="st-h2">{business.name}</p>
          {business.location && <p className="mt-3 text-[15px] st-muted">{business.location}</p>}
          <ul className="mt-7 flex flex-wrap justify-center gap-x-8 gap-y-3 text-[15px]">
            {contact.map((c) => (
              <li key={c.label}>
                <a href={c.to} {...out}>
                  {c.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {layout === 'grande' && (
        <div className="pt-14 lg:pt-20 overflow-hidden">
          <div className="st-wrap flex flex-col sm:flex-row justify-between gap-8 text-[15px]">
            <p className="max-w-sm st-muted">{business.description}</p>
            <ul className="flex flex-wrap gap-x-8 gap-y-3">
              {contact.map((c) => (
                <li key={c.label}>
                  <a href={c.to} {...out}>
                    {c.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <p
            aria-hidden
            className="font-heading text-center whitespace-nowrap leading-none pt-10 pb-6"
            style={{ fontSize: `min(calc(150vw / ${Math.max(5, business.name.length)}), 19rem)`, fontWeight: 'var(--title-weight)' } as CSSProperties}
          >
            {business.name}
          </p>
        </div>
      )}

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
