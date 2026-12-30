import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Product, StudioSection } from '../../types';
import { waLink } from '../../utils/whatsapp';
import { useStore } from '../StoreContext';
import { AddButton, QuickAdd, useProduct } from '../ProductCard';
import { Icon, Photo, Price, isSoldOut, money, productImages, sized } from '../ui';
import { Shell } from './Shell';

interface HeroData {
  s: StudioSection;
  title: string;
  sub?: string;
  image?: string;
  /** true = foto horizontal de portada; false = foto de un producto. */
  isCover: boolean;
  shots: Product[]; // productos con foto, el de la portada primero
  cta: ReactNode;
  chat: ReactNode;
}

function Img({ src, width, className = '' }: { src: string; width: number; className?: string }) {
  return <img src={sized(src, width)} alt="" className={`st-photo w-full h-full object-cover ${className}`} />;
}

/** Portada. Cada composición resuelve también el caso de no tener foto de portada. */
export default function Hero({ s }: { s: StudioSection }) {
  const { business, base, engine, products, cover } = useStore();
  const withPhoto = products.filter((p) => p.imageUrl && !isSoldOut(p));
  const image = s.imageUrl || cover || withPhoto[0]?.imageUrl;
  const data: HeroData = {
    s,
    // La frase del negocio es el titular (su nombre ya está arriba, en el menú).
    title: s.title || business.tagline || business.name,
    sub: s.text ?? business.description,
    image,
    isCover: !!(s.imageUrl || cover),
    shots: withPhoto,
    cta: (
      <Link to={`${base}/?ver=todo`} className="st-button st-cta">
        {s.button || engine.ctaLabel}
      </Link>
    ),
    chat: (
      <a href={waLink(business.whatsapp)} target="_blank" rel="noreferrer" className="text-[15px] font-medium underline underline-offset-4">
        Escribir por WhatsApp
      </a>
    ),
  };
  const Layout = LAYOUTS[s.layout] || Panel;
  return <Layout {...data} />;
}

function Actions({ cta, chat, className = '' }: Pick<HeroData, 'cta' | 'chat'> & { className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-7 gap-y-4 ${className}`}>
      {cta}
      {chat}
    </div>
  );
}

// ---------- Composiciones de los motores ----------

/** Moda: columna de texto angosta con una segunda foto abajo y la principal sangrada a la derecha. */
function Editorial({ s, title, sub, image, isCover, shots, cta }: HeroData) {
  const second = shots.find((p) => isCover || p.imageUrl !== image);
  return (
    <Shell s={s} flush className="overflow-hidden">
      <header className="grid lg:grid-cols-12 lg:gap-x-10 lg:min-h-[80vh]">
        {image && (
          <div className="lg:order-2 lg:col-span-7 h-[68vh] lg:h-auto lg:max-h-[940px] st-surface">
            <Img src={image} width={1600} />
          </div>
        )}
        <div className={`flex flex-col justify-between px-5 sm:px-8 lg:pl-12 lg:pr-0 pt-9 lg:pt-14 pb-2 lg:pb-12 ${image ? 'lg:col-span-5' : 'lg:col-span-12'}`}>
          <h1 className="st-h1">{title}</h1>
          <div className="mt-8 lg:mt-14 grid grid-cols-[1fr_1.2fr] lg:grid-cols-[1.1fr_1fr] gap-5 lg:gap-8 items-end">
            {second && (
              <div className="aspect-[3/4] st-surface overflow-hidden">
                <Img src={second.imageUrl!} width={600} />
              </div>
            )}
            <div>
              {sub && <p className="text-[15px] lg:text-lg leading-relaxed st-muted mb-7">{sub}</p>}
              {cta}
            </div>
          </div>
        </div>
      </header>
    </Shell>
  );
}

/** Comida: titular corto y, sin bajar, platillos con precio listos para agregar. */
function Counter({ s, title, sub, image, isCover, shots, cta, chat }: HeroData) {
  return (
    <Shell s={s} flush className="pt-8 lg:pt-14">
      <header>
        <div className="st-wrap lg:flex items-end justify-between gap-12">
          <h1 className="st-h1 max-w-4xl">{title}</h1>
          <div className="mt-4 lg:mt-0 lg:max-w-xs shrink-0">
            {sub && <p className="text-base lg:text-lg st-muted">{sub}</p>}
            <Actions cta={cta} chat={chat} className="mt-5" />
          </div>
        </div>
        <div className="st-rail gap-3 lg:gap-4 mt-8 lg:mt-12 px-5 sm:px-8 lg:px-12 scroll-pl-5 lg:scroll-pl-12">
          {isCover && image && (
            <div className="relative w-[84vw] lg:w-[52vw] h-[46vh] lg:h-[54vh] st-corner overflow-hidden">
              <Img src={image} width={1600} />
            </div>
          )}
          {shots.slice(0, 7).map((p) => (
            <CounterItem key={p.id} product={p} />
          ))}
        </div>
      </header>
    </Shell>
  );
}

function CounterItem({ product }: { product: Product }) {
  const { to } = useProduct(product);
  return (
    <article className="relative w-[66vw] sm:w-[300px] lg:w-[25vw] h-[46vh] lg:h-[54vh] st-corner overflow-hidden st-surface">
      <Link to={to} className="block w-full h-full" aria-label={product.name}>
        <Photo src={product.imageUrl} name={product.name} width={800} eager />
      </Link>
      <div className="absolute inset-x-3 bottom-3 st-bg st-corner pl-4 pr-2 py-2 flex items-center justify-between gap-2">
        <div className="min-w-0 leading-tight">
          <p className="font-semibold truncate">{product.name}</p>
          <p className="text-lg font-bold">{money(product.price)}</p>
        </div>
        <QuickAdd product={product} />
      </div>
    </article>
  );
}

/** Restaurante: la foto ocupa la pantalla y abajo queda lo práctico: horario, lugar y pedido. */
function Cinema({ s, title, sub, image, isCover, cta }: HeroData) {
  const { business } = useStore();
  const facts = [
    business.schedule && { icon: 'clock', text: business.schedule },
    business.location && { icon: 'pin', text: business.location },
  ].filter(Boolean) as { icon: 'clock' | 'pin'; text: string }[];
  return (
    <Shell s={s} flush>
      <header className="relative min-h-[88vh] flex flex-col overflow-hidden">
        {image && (
          <div className={`absolute inset-0 ${isCover ? '' : 'lg:left-[42%]'}`}>
            <Img src={image} width={1920} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/25" />
            {!isCover && <div className="hidden lg:block absolute inset-y-0 left-0 w-1/2" style={{ background: 'linear-gradient(to right, var(--store-bg), transparent)' }} />}
          </div>
        )}
        <div className={`relative flex-1 flex flex-col justify-end st-wrap pt-32 pb-10 lg:pb-14 ${isCover ? 'items-center text-center' : ''}`} style={image ? { color: '#fff' } : undefined}>
          <h1 className="st-h1 max-w-5xl">{title}</h1>
          {sub && <p className="mt-5 text-base lg:text-xl max-w-xl opacity-90">{sub}</p>}
          <div className="mt-8" style={image ? ({ '--ink': '#fff', '--store-bg': '#16171B' } as any) : undefined}>
            {cta}
          </div>
        </div>
        {facts.length > 0 && (
          <div className="relative border-t" style={{ borderColor: 'rgba(255,255,255,.25)', color: '#fff', backgroundColor: 'rgba(0,0,0,.35)' }}>
            <div className="st-wrap py-4 lg:py-5 flex flex-col sm:flex-row sm:justify-center gap-x-12 gap-y-2 text-[15px]">
              {facts.map((f) => (
                <p key={f.icon} className="flex items-center gap-2.5">
                  <Icon name={f.icon} size={18} />
                  {f.text}
                </p>
              ))}
            </div>
          </div>
        )}
      </header>
    </Shell>
  );
}

/** Empresa: titular, renglón de datos y foto panorámica (o las tres primeras fichas). */
function Corporate({ s, title, sub, image, isCover, shots, cta, chat }: HeroData) {
  const { business } = useStore();
  return (
    <Shell s={s} flush className="pt-10 lg:pt-20">
      <header className="st-wrap">
        <h1 className="st-h1 max-w-5xl">{title}</h1>
        <div className="mt-8 lg:mt-12 grid lg:grid-cols-12 gap-x-10 gap-y-7 items-end">
          {sub && <p className="lg:col-span-5 text-base lg:text-xl leading-relaxed st-muted">{sub}</p>}
          <dl className="lg:col-span-3 text-[15px] space-y-1.5">
            {business.location && (
              <div>
                <dt className="sr-only">Ubicación</dt>
                <dd>{business.location}</dd>
              </div>
            )}
            {business.schedule && (
              <div>
                <dt className="sr-only">Horario</dt>
                <dd className="st-muted">{business.schedule}</dd>
              </div>
            )}
          </dl>
          <Actions cta={cta} chat={chat} className="lg:col-span-4 lg:justify-end lg:col-start-9" />
        </div>
        {isCover && image ? (
          <div className="mt-10 lg:mt-16 aspect-[4/3] sm:aspect-[21/9] st-corner overflow-hidden st-surface">
            <Img src={image} width={1920} />
          </div>
        ) : (
          shots.length > 0 && (
            <div className="mt-10 lg:mt-16 grid grid-cols-2 lg:grid-cols-3 gap-px st-corner overflow-hidden border st-line" style={{ backgroundColor: 'var(--line)' }}>
              {shots.slice(0, 3).map((p, i) => (
                <CorporateItem key={p.id} product={p} wide={i === 0} />
              ))}
            </div>
          )
        )}
      </header>
    </Shell>
  );
}

function CorporateItem({ product, wide }: { product: Product; wide: boolean }) {
  const { to, detail } = useProduct(product);
  return (
    <Link to={to} className={`st-bg ${wide ? 'col-span-2 lg:col-span-1' : ''}`}>
      <div className={`${wide ? 'aspect-[2/1] lg:aspect-[4/3]' : 'aspect-[4/3]'} st-surface`}>
        <Photo src={product.imageUrl} name="" width={900} eager />
      </div>
      <div className="p-4 lg:p-5">
        <p className="font-semibold">{product.name}</p>
        <p className="text-sm st-muted">{detail || money(product.price)}</p>
      </div>
    </Link>
  );
}

// ---------- Composiciones de Studio ----------

/** Un solo producto al frente, comprable desde la portada. */
function Star({ s, shots, title, sub, cta }: HeroData) {
  const p = shots.find((x) => x.featured) || shots[0];
  if (!p) return <Plain {...({ s, title, sub, cta, shots, isCover: false, chat: null } as HeroData)} />;
  return <StarProduct s={s} product={p} title={title} sub={sub} image={s.imageUrl} others={shots.filter((x) => x.id !== p.id).slice(0, 3)} />;
}

function StarProduct({ s, product, title, sub, image, others }: { s: StudioSection; product: Product; title: string; sub?: string; image?: string; others: Product[] }) {
  const { to, detail } = useProduct(product);
  const { base } = useStore();
  return (
    <Shell s={s} flush className="pt-5 lg:pt-8">
      <header className="st-wrap grid lg:grid-cols-[1.35fr_1fr] gap-7 lg:gap-14">
        <Link to={to} className="block h-[56vh] lg:h-[78vh] st-corner overflow-hidden st-surface" aria-label={product.name}>
          <Photo src={image || productImages(product)[0]} name={product.name} width={1500} eager />
        </Link>
        <div className="flex flex-col justify-between gap-10">
          <div className="lg:pt-4">
            <h1 className="st-h1">{title}</h1>
            {sub && <p className="mt-4 text-base lg:text-lg st-muted max-w-md">{sub}</p>}
          </div>
          <div>
            <p className="text-sm st-muted">{detail || product.category}</p>
            <p className="st-h3 mt-1">{product.name}</p>
            {product.description && <p className="mt-3 st-muted line-clamp-3 max-w-md">{product.description}</p>}
            <div className="mt-6 flex items-center gap-5">
              <AddButton product={product} solid className="px-7 !py-4 !text-base" />
              <Price product={product} className="text-2xl" />
            </div>
            {others.length > 0 && (
              <div className="mt-9 pt-5 border-t st-line grid grid-cols-3 gap-3">
                {others.map((o) => (
                  <Link key={o.id} to={`${base}/producto/${o.id}`} className="block text-sm">
                    <span className="block aspect-square st-corner overflow-hidden st-surface">
                      <Photo src={o.imageUrl} name="" width={300} />
                    </span>
                    <span className="block mt-2 leading-snug line-clamp-1">{o.name}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>
    </Shell>
  );
}

/** Pieza enmarcada al centro, con mucho silencio alrededor. */
function Luxury({ s, title, sub, image, cta }: HeroData) {
  return (
    <Shell s={s} flush className="pt-10 lg:pt-16 pb-8">
      <header className="st-wrap flex flex-col items-center text-center">
        {image && (
          <div className="p-2.5 lg:p-3.5 border st-line">
            <div className="h-[48vh] lg:h-[60vh] aspect-[3/4] overflow-hidden st-surface">
              <Img src={image} width={1100} />
            </div>
          </div>
        )}
        <h1 className="st-h1 mt-9 lg:mt-12 max-w-4xl">{title}</h1>
        {sub && <p className="mt-4 text-[15px] lg:text-base st-muted max-w-md leading-relaxed">{sub}</p>}
        <div className="mt-8">{cta}</div>
      </header>
    </Shell>
  );
}

/** Portada de revista: el nombre como cabezal y los productos como titulares. */
function Magazine({ s, title, sub, image, shots, cta }: HeroData) {
  const { business, base } = useStore();
  const size = `min(calc(150vw / ${Math.max(5, business.name.length)}), 17rem)`;
  return (
    <Shell s={s} flush>
      <header className="relative min-h-[92vh] flex flex-col justify-between overflow-hidden" style={image ? { color: '#fff' } : undefined}>
        {image && (
          <>
            <div className="absolute inset-0">
              <Img src={image} width={1920} />
            </div>
            <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/5 to-black/80" />
          </>
        )}
        <p aria-hidden className="relative text-center whitespace-nowrap font-heading leading-[0.85] pt-5" style={{ fontSize: size, fontWeight: 'var(--title-weight)' as any }}>
          {business.name}
        </p>
        <div className="relative st-wrap pb-10 lg:pb-14 grid lg:grid-cols-[1.5fr_1fr] gap-8 lg:gap-16 items-end">
          <div>
            <h1 className="st-h1">{title}</h1>
            {sub && <p className="mt-4 text-base lg:text-lg max-w-lg opacity-90">{sub}</p>}
            <div className="mt-7" style={image ? ({ '--ink': '#fff', '--store-bg': '#16171B' } as any) : undefined}>
              {cta}
            </div>
          </div>
          <ul>
            {shots.slice(0, 3).map((p) => (
              <li key={p.id} className="border-t border-white/40">
                <Link to={`${base}/producto/${p.id}`} className="flex justify-between gap-4 py-3 text-lg st-link">
                  <span>{p.name}</span>
                  <span className="shrink-0">{money(p.price)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </header>
    </Shell>
  );
}

/** Mosaico de fotos con el titular metido en una de las piezas. */
function Collage({ s, title, sub, image, isCover, shots, cta }: HeroData) {
  const photos = [...(isCover && image ? [image] : []), ...shots.map((p) => p.imageUrl!)].slice(0, 4);
  const cell = 'st-corner overflow-hidden st-surface';
  return (
    <Shell s={s} flush className="pt-3 lg:pt-5">
      <header className="px-3 lg:px-5 grid grid-cols-2 lg:grid-cols-4 lg:grid-rows-[repeat(2,41vh)] gap-3 lg:gap-4">
        <div
          className="col-span-2 lg:row-start-1 lg:col-start-2 st-corner p-6 lg:p-9 flex flex-col justify-between gap-7"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-on)', '--ink': 'var(--accent-on)' } as any}
        >
          <h1 className="st-h1 !text-[clamp(2.2rem,4.3vw,4.4rem)]">{title}</h1>
          <div className="flex flex-wrap items-end justify-between gap-5">
            {sub && <p className="max-w-xs text-[15px] opacity-90">{sub}</p>}
            <div style={{ '--accent': 'var(--store-bg)', '--accent-on': 'color-mix(in srgb, var(--store-bg) 10%, #16171B)' } as any}>{cta}</div>
          </div>
        </div>
        {photos[0] && (
          <div className={`${cell} h-[48vh] lg:h-auto lg:row-span-2 lg:col-start-1 lg:row-start-1`}>
            <Img src={photos[0]} width={900} />
          </div>
        )}
        {photos[1] && (
          <div className={`${cell} h-[48vh] lg:h-auto lg:row-span-2 lg:col-start-4 lg:row-start-1`}>
            <Img src={photos[1]} width={900} />
          </div>
        )}
        {photos[2] && (
          <div className={`${cell} h-[24vh] lg:h-auto lg:row-start-2 lg:col-start-2 ${photos[3] ? '' : 'col-span-2'}`}>
            <Img src={photos[2]} width={800} />
          </div>
        )}
        {photos[3] && (
          <div className={`${cell} h-[24vh] lg:h-auto lg:row-start-2 lg:col-start-3`}>
            <Img src={photos[3]} width={800} />
          </div>
        )}
      </header>
    </Shell>
  );
}

/** Titular al máximo tamaño y la foto saliéndose por abajo. */
function Block({ s, title, sub, image, cta, chat }: HeroData) {
  return (
    <Shell s={s} flush className="overflow-hidden">
      <header className="st-wrap pt-8 lg:pt-10">
        <h1 className="st-h0">{title}</h1>
        <div className="mt-7 lg:mt-10 grid lg:grid-cols-[1fr_1.7fr] gap-8 lg:gap-14">
          <div className="lg:pb-14 flex flex-col justify-end">
            {sub && <p className="text-lg lg:text-2xl leading-snug font-medium">{sub}</p>}
            <Actions cta={cta} chat={chat} className="mt-7" />
          </div>
          {image && (
            <div className="h-[44vh] lg:h-[58vh] -mr-5 sm:-mr-8 lg:-mr-12 overflow-hidden">
              <Img src={image} width={1500} />
            </div>
          )}
        </div>
      </header>
    </Shell>
  );
}

// ---------- Encabezados clásicos ----------

function Plain({ s, title, sub, cta, chat }: HeroData) {
  return (
    <Shell s={s} flush className="pt-14 lg:pt-24 pb-4 lg:pb-8">
      <header className="st-wrap">
        <h1 className="st-h0">{title}</h1>
        <div className="mt-8 lg:mt-12 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          {sub && <p className="text-base lg:text-xl st-muted max-w-xl leading-relaxed">{sub}</p>}
          <Actions cta={cta} chat={chat} />
        </div>
      </header>
    </Shell>
  );
}

function Split({ s, title, sub, image, cta, chat }: HeroData) {
  return (
    <Shell s={s} flush>
      <header className="grid lg:grid-cols-2 lg:min-h-[78vh]">
        <div className="relative min-h-[52vh] lg:order-2 st-surface overflow-hidden">
          {image ? (
            <div className="absolute inset-0">
              <Img src={image} width={1400} />
            </div>
          ) : (
            <div className="absolute inset-0" style={{ backgroundColor: 'var(--accent)' }} />
          )}
        </div>
        <div className="flex flex-col justify-center px-5 sm:px-10 lg:px-16 xl:px-24 py-14 lg:py-20">
          <h1 className="st-h1">{title}</h1>
          {sub && <p className="mt-6 text-base lg:text-lg st-muted max-w-md">{sub}</p>}
          <Actions cta={cta} chat={chat} className="mt-9" />
        </div>
      </header>
    </Shell>
  );
}

function Full(data: HeroData) {
  const { s, title, sub, image, isCover, cta, chat } = data;
  // Sin foto de portada, una foto de producto ampliada a toda la pantalla se ve mal.
  if (!isCover && image) return <Panel {...data} />;
  return (
    <Shell s={image || s.tone ? s : { ...s, tone: 'marca' }} flush>
      <header className="relative overflow-hidden flex items-end min-h-[74vh] lg:min-h-[82vh]" style={image ? { color: '#fff', backgroundColor: '#16171B' } : undefined}>
        {image && (
          <>
            <div className="absolute inset-0">
              <Img src={image} width={1920} />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
          </>
        )}
        <div className="relative st-wrap w-full pb-12 lg:pb-20 pt-32">
          <h1 className="st-h1 max-w-4xl">{title}</h1>
          {sub && <p className="mt-5 text-base lg:text-lg max-w-xl opacity-90">{sub}</p>}
          <div style={image ? ({ '--ink': '#fff', '--store-bg': '#16171B' } as any) : undefined}>
            <Actions cta={cta} chat={chat} className="mt-8" />
          </div>
        </div>
      </header>
    </Shell>
  );
}

function Panel({ s, title, sub, image, cta, chat }: HeroData) {
  return (
    <Shell s={s} flush className="pt-4 lg:pt-6">
      <header className="st-wrap">
        <div
          className="grid lg:grid-cols-[1.1fr_1fr] overflow-hidden st-corner"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-on)', '--ink': 'var(--accent-on)' } as any}
        >
          <div className="flex flex-col justify-center px-6 sm:px-10 lg:px-16 py-12 lg:py-24">
            <h1 className="st-h1 !text-[clamp(2.3rem,4.6vw,4.4rem)]">{title}</h1>
            {sub && <p className="mt-5 text-base lg:text-lg opacity-90 max-w-md">{sub}</p>}
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4 [&_.st-cta]:!bg-[var(--accent-on)] [&_.st-cta]:!text-[var(--accent)]">
              {cta}
              {chat}
            </div>
          </div>
          {image && (
            <div className="relative min-h-[320px] lg:min-h-[460px]">
              <div className="absolute inset-0">
                <Img src={image} width={1200} />
              </div>
            </div>
          )}
        </div>
      </header>
    </Shell>
  );
}

const LAYOUTS: Record<string, (d: HeroData) => JSX.Element> = {
  editorial: Editorial, vitrina: Counter, cine: Cinema, corporativa: Corporate, producto: Star, lujo: Luxury,
  revista: Magazine, collage: Collage, bloque: Block, sencillo: Plain, dividido: Split, portada: Full, tarjeta: Panel,
};
