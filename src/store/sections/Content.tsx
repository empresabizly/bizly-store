import { Link } from 'react-router-dom';
import { StudioSection } from '../../types';
import { waLink } from '../../utils/whatsapp';
import { useStore } from '../StoreContext';
import { Icon, sized } from '../ui';
import { Head, Missing, Shell } from './Shell';

const Img = ({ src, width, className = '' }: { src: string; width: number; className?: string }) => (
  <img src={sized(src, width)} alt="" loading="lazy" className={`st-photo w-full h-full object-cover ${className}`} />
);

export function Story({ s }: { s: StudioSection }) {
  const { business, design } = useStore();
  const text = s.text || business.aboutText;
  const title = s.title || `Sobre ${business.name}`;
  const image = s.imageUrl || design.gallery?.[0]?.url;
  if (!text) return <Missing s={s} label="Texto e historia" text="Escribe aquí quién eres y qué hace distinto a tu negocio." />;

  if (s.layout === 'centrado') {
    const long = text.length > 220;
    return (
      <Shell s={s}>
        <div className="st-wrap max-w-5xl text-center">
          <h2 className={long ? 'st-h2' : 'st-muted text-base'}>{title}</h2>
          <p className={long ? 'mt-6 text-base lg:text-lg leading-relaxed st-muted whitespace-pre-line max-w-2xl mx-auto' : 'st-h2 mt-5 whitespace-pre-line'}>{text}</p>
        </div>
      </Shell>
    );
  }
  if (s.layout === 'columnas' || !image) {
    return (
      <Shell s={s}>
        <div className="st-wrap grid lg:grid-cols-12 gap-6 lg:gap-10">
          <h2 className="st-h2 lg:col-span-5">{title}</h2>
          <p className="lg:col-span-6 lg:col-start-7 text-base lg:text-xl leading-relaxed whitespace-pre-line">{text}</p>
        </div>
      </Shell>
    );
  }
  const right = s.layout === 'imagen_der';
  return (
    <Shell s={s} flush>
      <div className="grid lg:grid-cols-2">
        <div className={`min-h-[52vh] lg:min-h-[620px] relative ${right ? 'lg:order-2' : ''}`}>
          <div className="absolute inset-0">
            <Img src={image} width={1300} />
          </div>
        </div>
        <div className="flex flex-col justify-center px-5 sm:px-10 lg:px-20 py-14 lg:py-24">
          <h2 className="st-h2">{title}</h2>
          <p className="mt-5 text-base lg:text-lg leading-relaxed whitespace-pre-line max-w-prose opacity-90">{text}</p>
        </div>
      </div>
    </Shell>
  );
}

export function Banner({ s }: { s: StudioSection }) {
  const { base } = useStore();
  if (!s.title && !s.text && !s.imageUrl) return <Missing s={s} label="Banner" text="Escribe un título o sube una foto para anunciar algo." />;
  const button = s.button && (
    <Link to={`${base}/?ver=${s.source === 'ofertas' ? 'ofertas' : 'todo'}`} className="st-button st-cta shrink-0">
      {s.button}
    </Link>
  );
  if (s.layout === 'franja') {
    return (
      <Shell s={s.tone ? s : { ...s, tone: 'marca' }} className="!py-8 lg:!py-10">
        <div className="st-wrap flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            {s.title && <h2 className="st-h2">{s.title}</h2>}
            {s.text && <p className="mt-2 text-base lg:text-lg opacity-90">{s.text}</p>}
          </div>
          {button}
        </div>
      </Shell>
    );
  }
  if (s.layout === 'dividido' && s.imageUrl) {
    return (
      <Shell s={s}>
        <div className="st-wrap">
          <div className="grid lg:grid-cols-[1.4fr_1fr] st-surface st-corner overflow-hidden">
            <div className="aspect-[4/3] lg:aspect-auto lg:h-[520px]">
              <Img src={s.imageUrl} width={1300} />
            </div>
            <div className="p-7 lg:p-14 flex flex-col justify-center items-start">
              {s.title && <h2 className="st-h2">{s.title}</h2>}
              {s.text && <p className="mt-4 text-base lg:text-lg st-muted">{s.text}</p>}
              {button && <div className="mt-7">{button}</div>}
            </div>
          </div>
        </div>
      </Shell>
    );
  }
  const image = s.imageUrl;
  return (
    <Shell s={image || s.tone ? s : { ...s, tone: 'marca' }} flush>
      <div className="relative overflow-hidden" style={image ? ({ color: '#fff', backgroundColor: '#16171B', '--ink': '#fff', '--store-bg': '#16171B' } as any) : undefined}>
        {image && (
          <>
            <div className="absolute inset-0">
              <Img src={image} width={1920} />
            </div>
            <div className="absolute inset-0 bg-black/45" />
          </>
        )}
        <div className="relative st-wrap py-24 lg:py-40">
          {s.title && <h2 className="st-h1 max-w-4xl">{s.title}</h2>}
          {s.text && <p className="mt-4 text-base lg:text-xl opacity-90 max-w-2xl">{s.text}</p>}
          {button && <div className="mt-8">{button}</div>}
        </div>
      </div>
    </Shell>
  );
}

export function Points({ s }: { s: StudioSection }) {
  const items = (s.items || []).filter((i) => i.t.trim());
  if (items.length === 0) return <Missing s={s} label="Servicios o puntos clave" text="Escribe de 1 a 6 cosas que ofreces: servicios, formas de entrega, garantías reales." />;
  if (s.layout === 'filas') {
    return (
      <Shell s={s}>
        <div className="st-wrap lg:grid lg:grid-cols-[1fr_1.8fr] gap-12">
          <h2 className="st-h2 mb-6">{s.title || 'Lo que hacemos'}</h2>
          <dl className="border-b st-line">
            {items.map((i, n) => (
              <div key={n} className="border-t st-line py-5 lg:py-7 grid lg:grid-cols-2 gap-x-8 gap-y-2">
                <dt className="st-h3">{i.t}</dt>
                <dd className="st-muted leading-relaxed">{i.d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Shell>
    );
  }
  const cols = { 1: '', 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-3', 6: 'lg:grid-cols-3' }[items.length];
  const panel = s.layout === 'panel';
  return (
    <Shell s={s}>
      <div className="st-wrap">
        {(s.title || !panel) && <Head s={s} title="Lo que hacemos" />}
        <dl
          className={`grid sm:grid-cols-2 ${cols} ${panel ? 'gap-px border st-line st-corner overflow-hidden' : 'gap-x-10 gap-y-9'}`}
          style={panel ? { backgroundColor: 'var(--line)' } : undefined}
        >
          {items.map((i, n) => (
            <div key={n} className={panel ? 'st-bg p-6 lg:p-9' : ''}>
              <dt className="st-h3">{i.t}</dt>
              <dd className="mt-2 st-muted leading-relaxed">{i.d}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Shell>
  );
}

export function Gallery({ s }: { s: StudioSection }) {
  const { design, business } = useStore();
  const images = design.gallery || [];
  if (images.length === 0) return <Missing s={s} label="Galería" text="Sube fotos de tu local, tu proceso o tu equipo." />;
  const img = (i: number, className: string) => (
    <img
      key={images[i].id}
      src={sized(images[i].url, 1100)}
      alt={`${business.name}, foto ${i + 1}`}
      loading="lazy"
      className={`st-photo w-full object-cover st-corner ${className}`}
    />
  );
  return (
    <Shell s={s} className="overflow-hidden">
      <div className="st-wrap">
        <Head s={s} title="Conócenos" />
        {s.layout === 'carrusel' ? (
          <div className="st-rail gap-3 lg:gap-5 -mr-5 lg:-mr-12">{images.map((_, i) => img(i, '!w-[80vw] lg:!w-[44vw] h-[52vh]'))}</div>
        ) : s.layout === 'pareja' ? (
          <div className="grid lg:grid-cols-2 gap-3 lg:gap-8 items-start">{images.map((_, i) => img(i, i % 2 ? 'aspect-[4/5] lg:mt-24' : 'aspect-[4/3]'))}</div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 lg:gap-3 grid-flow-dense auto-rows-[42vw] lg:auto-rows-[20vw]">
            {images.map((_, i) => img(i, `h-full ${i === 0 || (i === 5 && images.length === 6) ? 'col-span-2 row-span-2' : ''}`))}
          </div>
        )}
      </div>
    </Shell>
  );
}

export function Faq({ s }: { s: StudioSection }) {
  const { design } = useStore();
  const items = (design.faq || []).filter((f) => f.q.trim());
  if (items.length === 0) return <Missing s={s} label="Preguntas frecuentes" text="Agrega las preguntas que más te hacen por WhatsApp." />;
  const list = (
    <div className="border-t st-line">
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
  return (
    <Shell s={s}>
      {s.layout === 'dos_columnas' ? (
        <div className="st-wrap grid lg:grid-cols-[1fr_1.6fr] gap-6 lg:gap-16">
          <h2 className="st-h2">{s.title || 'Preguntas frecuentes'}</h2>
          {list}
        </div>
      ) : (
        <div className="st-wrap">
          <div className="max-w-3xl mx-auto">
            <Head s={s} title="Preguntas frecuentes" />
            {list}
          </div>
        </div>
      )}
    </Shell>
  );
}

/** Horario, ubicación, entrega y WhatsApp, tomados de Configuración. */
export function Info({ s }: { s: StudioSection }) {
  const { business } = useStore();
  const facts = [
    business.schedule && { label: 'Horario', text: business.schedule },
    business.location && {
      label: 'Dónde estamos',
      text: business.location,
      link: { label: 'Abrir en el mapa', to: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(business.location)}` },
    },
    business.deliveryInfo && { label: 'Entrega', text: business.deliveryInfo },
  ].filter(Boolean) as { label: string; text: string; link?: { label: string; to: string } }[];
  if (facts.length === 0) return <Missing s={s} label="Horario y contacto" text="Escribe tu horario y ubicación en Configuración, Información." />;

  const chat = (
    <a href={waLink(business.whatsapp)} target="_blank" rel="noreferrer" className="st-button st-cta">
      Escribir por WhatsApp
    </a>
  );
  const fact = (f: (typeof facts)[number], big?: boolean) => (
    <div key={f.label}>
      <dt className="text-sm st-muted">{f.label}</dt>
      <dd className={`mt-1.5 whitespace-pre-line ${big ? 'st-h3' : 'text-base lg:text-lg'}`}>
        {f.text}
        {f.link && (
          <a href={f.link.to} target="_blank" rel="noreferrer" className="block st-body mt-2 text-[15px] font-medium underline underline-offset-4">
            {f.link.label}
          </a>
        )}
      </dd>
    </div>
  );
  if (s.layout === 'tarjeta') {
    return (
      <Shell s={s}>
        <div className="st-wrap grid lg:grid-cols-2 gap-10 lg:gap-20 lg:py-8">
          <div className="flex flex-col items-start justify-between gap-8">
            <h2 className="st-h1">{s.title || 'Visítanos o escríbenos'}</h2>
            {chat}
          </div>
          <dl className="space-y-7 lg:space-y-9">{facts.map((f) => fact(f, true))}</dl>
        </div>
      </Shell>
    );
  }
  if (s.layout === 'franja') {
    return (
      <Shell s={s} className="!py-0">
        <dl className="st-wrap">
          <div className="border-t st-line py-8 lg:py-10 flex flex-col lg:flex-row lg:justify-between gap-6 lg:gap-12">
            {facts.map((f) => fact(f))}
          </div>
        </dl>
      </Shell>
    );
  }
  return (
    <Shell s={s}>
      <div className="st-wrap">
        <Head s={s} title="Encuéntranos" />
        <dl className={`grid gap-8 lg:gap-14 ${facts.length > 1 ? 'sm:grid-cols-2' : ''} ${facts.length > 2 ? 'lg:grid-cols-3' : ''}`}>{facts.map((f) => fact(f))}</dl>
        <div className="mt-9">{chat}</div>
      </div>
    </Shell>
  );
}
