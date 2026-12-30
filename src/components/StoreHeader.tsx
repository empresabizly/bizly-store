import { Business, StoreDesign } from '../types';
import { StoreEngine, StoreTheme } from '../config/storeTemplates';
import { waLink } from '../utils/whatsapp';

interface Props {
  business: Business;
  coverUrl?: string;
  engine: StoreEngine;
  theme: StoreTheme;
  accent: string;
  categoryLabel?: string;
  buttonRadiusClass: string;
  layout: NonNullable<StoreDesign['header']>;
}

/** Encabezado de la tienda pública, en los 4 acomodos del estudio de diseño. */
export default function StoreHeader(props: Props) {
  switch (props.layout) {
    case 'portada':
      return <CoverHeader {...props} />;
    case 'dividido':
      return <SplitHeader {...props} />;
    case 'sencillo':
      return <SimpleHeader {...props} />;
    default:
      return <CardHeader {...props} />;
  }
}

function Logo({ business, theme, accent, className }: Props & { className: string }) {
  return business.logoUrl ? (
    <img src={business.logoUrl} alt={business.name} className={`${className} ${theme.logoShapeClass} object-cover bg-white`} />
  ) : (
    <div
      className={`${className} ${theme.logoShapeClass} flex items-center justify-center font-heading text-xl font-bold`}
      style={{ backgroundColor: accent, color: 'var(--accent-on)' }}
    >
      {business.name.charAt(0).toUpperCase()}
    </div>
  );
}

function ContactButton({ business, engine, accent, buttonRadiusClass }: Props) {
  return (
    <a
      href={waLink(business.whatsapp)}
      target="_blank"
      rel="noreferrer"
      id="contacto"
      className={`inline-flex items-center gap-2 px-6 py-2.5 ${buttonRadiusClass} text-sm font-semibold hover:opacity-90 transition`}
      style={{ backgroundColor: accent, color: 'var(--accent-on)' }}
    >
      {engine.ctaLabel}
    </a>
  );
}

function Socials({ business, className }: { business: Business; className: string }) {
  const { instagram, facebook } = business.socialLinks || {};
  if (!instagram && !facebook) return null;
  return (
    <div className={`flex gap-4 text-xs font-medium ${className}`}>
      {instagram && (
        <a href={`https://instagram.com/${instagram.replace('@', '')}`} target="_blank" rel="noreferrer">
          Instagram
        </a>
      )}
      {facebook && (
        <a href={facebook} target="_blank" rel="noreferrer">
          Facebook
        </a>
      )}
    </div>
  );
}

function facts({ business, engine }: Props): string {
  return [business.location, engine.showSchedule && business.schedule].filter(Boolean).join('  ·  ');
}

/** Foto grande de fondo con el nombre encima. */
function CoverHeader(props: Props) {
  const { business, coverUrl, accent, theme } = props;
  return (
    <header id="inicio" className="relative overflow-hidden text-white min-h-[380px] sm:min-h-[460px] flex items-end">
      {coverUrl ? (
        <img src={coverUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
      ) : (
        <div className="absolute inset-0" style={{ background: `linear-gradient(160deg, ${accent}, #0d0d0f 85%)` }} />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />
      <div className="relative w-full max-w-3xl mx-auto px-6 pb-10 pt-24">
        <Logo {...props} className="w-16 h-16 mb-4" />
        <h1 className={`text-4xl sm:text-6xl leading-[1.05] ${theme.headingWeightClass}`}>{business.name}</h1>
        {business.tagline && <p className="mt-3 text-base sm:text-lg text-white/90">{business.tagline}</p>}
        {business.description && <p className="mt-2 text-sm text-white/75 max-w-md">{business.description}</p>}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 mt-5">
          <ContactButton {...props} />
          <Socials business={business} className="text-white/80" />
        </div>
        {facts(props) && <p className="mt-4 text-xs text-white/70">{facts(props)}</p>}
      </div>
    </header>
  );
}

/** Texto de un lado y foto del otro (en celular, la foto va arriba). */
function SplitHeader(props: Props) {
  const { business, coverUrl, accent, theme } = props;
  return (
    <header id="inicio" className="max-w-5xl mx-auto sm:px-6 sm:pt-8 grid sm:grid-cols-2 sm:items-stretch">
      <div className="relative h-64 sm:h-auto sm:min-h-[380px] sm:order-2 overflow-hidden">
        {coverUrl ? (
          <img src={coverUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center" style={{ backgroundColor: accent }}>
            <span className="font-heading text-8xl font-bold" style={{ color: 'var(--accent-on)', opacity: 0.9 }}>
              {business.name.charAt(0).toUpperCase()}
            </span>
          </div>
        )}
      </div>
      <div className="bg-white px-6 sm:px-10 py-9 flex flex-col items-start justify-center">
        {business.logoUrl && <Logo {...props} className="w-12 h-12 mb-4" />}
        <h1 className={`text-3xl sm:text-5xl leading-tight ${theme.headingWeightClass}`}>{business.name}</h1>
        {business.tagline && (
          <p className="mt-2 text-sm font-medium" style={{ color: 'var(--accent-text)' }}>
            {business.tagline}
          </p>
        )}
        {business.description && <p className="mt-3 text-sm leading-relaxed text-black/60">{business.description}</p>}
        <div className="mt-6">
          <ContactButton {...props} />
        </div>
        {facts(props) && <p className="mt-4 text-xs text-black/50">{facts(props)}</p>}
        <Socials business={business} className="mt-3 text-black/50" />
      </div>
    </header>
  );
}

/** Sin foto: el nombre y directo a los productos. */
function SimpleHeader(props: Props) {
  const { business, theme } = props;
  return (
    <header id="inicio" className="max-w-3xl mx-auto px-6 pt-10 pb-2">
      <h1 className={`text-4xl sm:text-6xl leading-[1.05] ${theme.headingWeightClass}`}>{business.name}</h1>
      {(business.tagline || business.description) && (
        <p className="mt-3 text-sm sm:text-base text-black/60 max-w-lg">{business.tagline || business.description}</p>
      )}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 mt-5">
        <ContactButton {...props} />
        <Socials business={business} className="text-black/50" />
      </div>
      {facts(props) && <p className="mt-4 text-xs text-black/50">{facts(props)}</p>}
    </header>
  );
}

/** El encabezado de siempre: tarjeta sobre la portada (incluido en Gratis). */
function CardHeader(props: Props) {
  const { business, coverUrl, accent, theme, engine, categoryLabel } = props;
  return (
    <header id="inicio" className="relative">
      {coverUrl ? (
        <div className="w-full h-32 sm:h-56 bg-black/10">
          <img src={coverUrl} alt="" className="w-full h-full object-cover" />
        </div>
      ) : (
        <div className="w-full h-20 sm:h-28" style={{ background: `linear-gradient(135deg, ${accent}, #111)` }} />
      )}
      <div className="max-w-3xl mx-auto px-6">
        <div className="bg-white rounded-3xl shadow-lg -mt-8 sm:-mt-12 px-5 py-5 flex flex-col items-center text-center relative z-10">
          <Logo {...props} className="w-16 h-16 border-4 border-white shadow-md -mt-12" />
          <h1 className={`${theme.heroNameSizeClass} ${theme.headingWeightClass} tracking-tight mt-2`}>{business.name}</h1>
          {business.tagline && (
            <p className="text-xs font-medium mt-0.5" style={{ color: 'var(--accent-text)' }}>
              {business.tagline}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-2 text-xs">
            {categoryLabel && (
              <span
                className="px-2.5 py-0.5 rounded-full font-medium"
                style={{ backgroundColor: `${accent}15`, color: 'var(--accent-text)' }}
              >
                {categoryLabel}
              </span>
            )}
            {business.location && (
              <span className="px-2.5 py-0.5 rounded-full bg-black/5 text-black/50 font-medium">📍 {business.location}</span>
            )}
            {engine.showSchedule && business.schedule && (
              <span className="px-2.5 py-0.5 rounded-full bg-black/5 text-black/50 font-medium">🕒 {business.schedule}</span>
            )}
          </div>
          {business.description && (
            <p className="text-black/55 mt-2 max-w-md text-xs leading-snug">{business.description}</p>
          )}
          <Socials business={business} className="mt-2 text-black/50" />
          <div className="mt-3">
            <ContactButton {...props} />
          </div>
        </div>
      </div>
    </header>
  );
}
