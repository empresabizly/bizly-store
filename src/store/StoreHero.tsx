import { Link } from 'react-router-dom';
import { Business, StoreDesign } from '../types';
import { StoreTheme } from '../config/storeTemplates';
import { waLink } from '../utils/whatsapp';
import { accentStyle, sized } from './ui';

interface Props {
  business: Business;
  /** Foto de portada o, si no hay, la de un producto de la tienda. */
  image?: string;
  imageIsCover: boolean;
  theme: StoreTheme;
  layout: NonNullable<StoreDesign['header']>;
  ctaLabel: string;
  ctaTo: string;
}

export default function StoreHero(props: Props) {
  const { business, image, imageIsCover, theme, layout } = props;
  // La frase del negocio es el titular (su nombre ya está arriba, en el menú).
  const headline = business.tagline || business.name;
  const sub = business.description;

  // Sin foto de portada pero con fotos de producto, el panel clásico luce más
  // que un bloque de color vacío.
  if (layout === 'portada' && (imageIsCover || !image)) {
    const showImage = !!image;
    return (
      <header
        className="relative overflow-hidden flex items-end min-h-[74vh] lg:min-h-[82vh]"
        style={showImage ? { color: '#fff', backgroundColor: '#16171B' } : accentStyle}
      >
        {showImage && (
          <>
            <img src={sized(image, 1920)} alt="" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
          </>
        )}
        <div className="relative st-wrap w-full pb-12 lg:pb-20 pt-32">
          <h1 className={`text-5xl sm:text-6xl lg:text-8xl leading-[0.98] max-w-4xl text-balance ${theme.headingWeightClass}`}>{headline}</h1>
          {sub && <p className="mt-5 text-base lg:text-lg max-w-xl opacity-90">{sub}</p>}
          <div className="mt-8">
            <Actions {...props} inverted={!showImage} />
          </div>
        </div>
      </header>
    );
  }

  if (layout === 'dividido') {
    return (
      <header className="grid lg:grid-cols-2 lg:min-h-[78vh]">
        <div className="relative min-h-[52vh] lg:order-2 st-surface overflow-hidden">
          {image ? (
            <img src={sized(image, 1400)} alt="" className="absolute inset-0 w-full h-full object-cover" />
          ) : (
            <div className="absolute inset-0" style={accentStyle} />
          )}
        </div>
        <div className="flex flex-col justify-center px-5 sm:px-10 lg:px-16 xl:px-24 py-14 lg:py-20">
          <h1 className={`text-4xl sm:text-5xl xl:text-7xl leading-[1.03] text-balance ${theme.headingWeightClass}`}>{headline}</h1>
          {sub && <p className="mt-6 text-base lg:text-lg st-muted max-w-md">{sub}</p>}
          <div className="mt-9">
            <Actions {...props} />
          </div>
        </div>
      </header>
    );
  }

  if (layout === 'sencillo') {
    return (
      <header className="st-wrap pt-14 lg:pt-24 pb-4 lg:pb-8">
        <h1 className={`text-5xl sm:text-7xl lg:text-9xl leading-[0.95] text-balance ${theme.headingWeightClass}`}>{headline}</h1>
        <div className="mt-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          {sub && <p className="text-base lg:text-lg st-muted max-w-lg">{sub}</p>}
          <Actions {...props} />
        </div>
      </header>
    );
  }

  // Clásico: panel con el color de la marca y una foto. Es el del plan Gratis.
  return (
    <header className="st-wrap pt-4 lg:pt-6">
      <div className={`grid lg:grid-cols-[1.1fr_1fr] overflow-hidden ${theme.cardRadiusClass}`} style={accentStyle}>
        <div className="flex flex-col justify-center px-6 sm:px-10 lg:px-16 py-12 lg:py-24">
          <h1 className={`text-4xl sm:text-5xl xl:text-6xl leading-[1.05] text-balance ${theme.headingWeightClass}`}>{headline}</h1>
          {sub && <p className="mt-5 text-base lg:text-lg opacity-90 max-w-md">{sub}</p>}
          <div className="mt-8">
            <Actions {...props} inverted />
          </div>
        </div>
        {image && (
          <div className="relative min-h-[320px] lg:min-h-[460px]">
            <img src={sized(image, 1200)} alt="" className="absolute inset-0 w-full h-full object-cover" />
          </div>
        )}
      </div>
    </header>
  );
}

function Actions({ business, ctaLabel, ctaTo, inverted }: Props & { inverted?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
      <Link
        to={ctaTo}
        className="st-button px-8 py-4"
        style={inverted ? { backgroundColor: 'var(--accent-on)', color: 'var(--accent)' } : accentStyle}
      >
        {ctaLabel}
      </Link>
      <a href={waLink(business.whatsapp)} target="_blank" rel="noreferrer" className="text-[15px] font-medium underline underline-offset-4">
        Escribir por WhatsApp
      </a>
    </div>
  );
}
