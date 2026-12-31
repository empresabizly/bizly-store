import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PLAN_FEATURES, PLAN_ORDER, TRIAL_DAYS, TRIAL_PLAN, TRIAL_PRODUCTS, YEAR_COSTS_MONTHS, planIncludes, planPrice, yearSaving } from '../config/plans';
import { PRESETS } from '../config/recipes';
import { DEMOS } from '../demos/data';
import { track } from '../growth/metrics';
import { FAQ } from '../marketing/pages';
import { CreateButton, FaqList, Phone, SiteFooter, SiteHeader, StickyCreate } from '../marketing/parts';

const WRAP = 'max-w-6xl mx-auto px-5 sm:px-6';
const H2 = 'font-heading font-bold tracking-tight text-[2rem] leading-[1.1] lg:text-5xl';

export default function Landing() {
  useEffect(() => {
    track('visita');
    document.title = 'Bizly Store: tu tienda online con pedidos por WhatsApp';
  }, []);
  // Llegar con /#planes desde otra página: la sección existe hasta que se dibuja.
  useEffect(() => {
    if (window.location.hash.length > 1) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);
  return (
    <div className="bg-white text-bizly-ink overflow-x-clip">
      <SiteHeader />
      <main>
        <Hero />
        <OrderFlow />
        <Examples />
        <Studio />
        <OnYourPhone />
        <Pricing />
        <section id="preguntas" className="py-14 lg:py-24 scroll-mt-4">
          <div className={`${WRAP} grid lg:grid-cols-[1fr_1.6fr] gap-8 lg:gap-16`}>
            <h2 className={H2}>Lo que todos preguntan</h2>
            <FaqList items={FAQ} />
          </div>
        </section>
        <Close />
      </main>
      <SiteFooter />
      <StickyCreate />
    </div>
  );
}

const LEFT = ['moda1', 'comida5', 'tecno3', 'creative4', 'belleza1'];
const RIGHT = ['comida1', 'tecno2', 'moda3', 'luxury2', 'creative1'];

function Shelf({ photos, up, className }: { photos: string[]; up?: boolean; className: string }) {
  return (
    <div aria-hidden className={`absolute inset-y-0 overflow-hidden ${className}`}>
      <div className={up ? 'bz-sube' : 'bz-baja'}>
        {[...photos, ...photos].map((p, i) => (
          <img key={i} src={`/demos/${p}.webp`} alt="" width={320} height={400} decoding="async" className="block w-full aspect-[4/5] object-cover rounded-xl mb-3 sm:mb-4" />
        ))}
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section className="bg-bizly-dark text-white overflow-hidden">
      <div className={`${WRAP} grid lg:grid-cols-[1.02fr_1fr] lg:gap-10 items-center`}>
        <div className="pt-6 pb-9 lg:py-16" data-crear>
          <h1 className="font-heading font-bold tracking-[-0.03em] leading-[1.02] text-[2.75rem] sm:text-6xl lg:text-[4.3rem]">
            Tu negocio merece su propia tienda online.
          </h1>
          <p className="mt-5 text-lg lg:text-xl text-white/80 leading-relaxed max-w-lg">
            Crea tu tienda, publica tus productos y recibe pedidos directamente por WhatsApp. Empieza gratis, sin complicaciones.
          </p>
          <div className="mt-7 flex flex-col sm:flex-row gap-3 sm:items-center sm:gap-6">
            <CreateButton className="text-lg" />
            <a href="#ejemplos" className="py-2 text-center font-medium underline underline-offset-[6px] decoration-white/40 hover:decoration-bizly-lime">
              Ver tiendas de ejemplo
            </a>
          </div>
          <p className="mt-5 text-[15px] text-white/65">Sin tarjeta. Sin comisión por venta.</p>
        </div>
        <div className="relative h-[430px] sm:h-[560px] lg:h-[680px] -mx-5 sm:mx-0">
          <Shelf photos={LEFT} up className="left-0 w-[31%]" />
          <Shelf photos={RIGHT} className="right-0 w-[31%]" />
          <Phone demo="comida" moves eager alt="Recorrido por Miga Dulce, una tienda de ejemplo de postres, en un celular" className="absolute left-1/2 -translate-x-1/2 top-3 lg:top-10 w-[58%] sm:w-[280px] lg:w-[292px]" />
        </div>
      </div>
    </section>
  );
}

/** Qué pasa con un pedido, con las pantallas de verdad y el mensaje tal como llega. */
function OrderFlow() {
  return (
    <section className="bg-bizly-lime text-bizly-dark py-14 lg:py-24">
      <div className={WRAP}>
        <h2 className={`${H2} max-w-3xl`}>Tu cliente escoge. A ti te llega el pedido completo.</h2>
        <ol className="mt-9 lg:mt-14 grid md:grid-cols-3 gap-10 md:gap-7 lg:gap-12">
          <li>
            <div className="md:h-64 flex items-end justify-center">
              <div className="w-56 bg-white rounded-xl overflow-hidden -rotate-2">
                <img src="/demos/comida2.webp" alt="" width={320} height={400} loading="lazy" className="w-full h-36 object-cover object-[50%_58%]" />
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <div className="leading-tight">
                    <p className="font-semibold">Pastel de fresas</p>
                    <p className="text-sm text-black/60">$480</p>
                  </div>
                  <span aria-hidden className="w-10 h-10 rounded-full bg-[#C2456B] text-white grid place-items-center text-2xl leading-none">+</span>
                </div>
              </div>
            </div>
            <h3 className="mt-6 font-heading font-bold text-xl">Escoge sin preguntarte</h3>
            <p className="mt-1.5 leading-relaxed">Fotos, precios, tallas y sabores a la vista. Se acabó contestar "¿precio?" todo el día.</p>
          </li>
          <li>
            <div className="md:h-64 flex items-end justify-center">
              <div className="w-72 max-w-full rounded-xl rounded-tr-none bg-white p-4 text-[14px] leading-relaxed">
                <p>Hola, soy Mariana. Quiero hacer este pedido en Miga Dulce:</p>
                <p className="mt-2">- Pastel de fresas (10 personas) x1: $480<br />- Caja de 3 donas x2: $190</p>
                <p className="mt-2 font-semibold">Total: $670 MXN</p>
                <p className="mt-2">Entrega: mañana a las 6, paso por él</p>
              </div>
            </div>
            <h3 className="mt-6 font-heading font-bold text-xl">Te escribe por WhatsApp</h3>
            <p className="mt-1.5 leading-relaxed">Un solo mensaje con todo: qué quiere, cuánto es y cómo se lo entregas.</p>
          </li>
          <li>
            <div className="md:h-64 flex items-end justify-center">
              <div className="w-72 max-w-full bg-bizly-dark text-white rounded-xl overflow-hidden rotate-1 text-[15px]">
                <p className="px-4 py-3 border-b border-white/15 font-heading font-semibold">Pedidos</p>
                {[['Mariana', '$670', 'Nuevo'], ['Don Beto', '$95', 'Confirmado'], ['Lucía', '$240', 'Completado']].map(([n, t, s], i) => (
                  <p key={n} className="px-4 py-3 border-b border-white/10 last:border-0 flex items-center justify-between">
                    <span>{n}<span className={`block text-xs ${i ? 'text-white/55' : 'text-bizly-lime'}`}>{s}</span></span>
                    <span className="font-semibold tabular-nums">{t}</span>
                  </p>
                ))}
              </div>
            </div>
            <h3 className="mt-6 font-heading font-bold text-xl">Cobras como siempre</h3>
            <p className="mt-1.5 leading-relaxed">Efectivo, transferencia o tu terminal. No cobramos comisión, y cada pedido queda anotado en tu panel.</p>
          </li>
        </ol>
      </div>
    </section>
  );
}

function Examples() {
  const [key, setKey] = useState(DEMOS[0].key);
  const demo = DEMOS.find((d) => d.key === key) || DEMOS[0];
  const ink = demo.dark ? '#FFFFFF' : '#0B0F19';
  return (
    <section id="ejemplos" className="scroll-mt-0 transition-colors duration-300" style={{ backgroundColor: demo.bg, color: ink }}>
      <div className={`${WRAP} py-14 lg:py-24`}>
        <h2 className={`${H2} max-w-3xl`}>Descubre cómo podría verse tu tienda</h2>
        <div role="tablist" aria-label="Giros" className="mt-7 -mx-5 px-5 sm:mx-0 sm:px-0 flex gap-6 lg:gap-9 overflow-x-auto no-scrollbar border-b" style={{ borderColor: demo.dark ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.2)' }}>
          {DEMOS.map((d) => (
            <button
              key={d.key}
              id={`giro-${d.key}`}
              role="tab"
              aria-selected={d.key === key}
              aria-controls="giro"
              onClick={() => { setKey(d.key); track('ver_ejemplo'); }}
              className={`shrink-0 py-3.5 border-b-[3px] -mb-px text-[17px] whitespace-nowrap ${d.key === key ? 'border-current font-semibold' : 'border-transparent opacity-75 hover:opacity-100'}`}
            >
              {d.label}
            </button>
          ))}
        </div>
        <div id="giro" role="tabpanel" aria-labelledby={`giro-${demo.key}`} className="mt-9 lg:mt-14 grid md:grid-cols-[minmax(0,300px)_1fr] gap-9 lg:gap-16 items-center">
          <Phone key={demo.key} demo={demo.key} moves alt={`${demo.store}, tienda de ejemplo de ${demo.label.toLowerCase()}`} className="w-[250px] sm:w-[280px] mx-auto bz-entra" />
          <div>
            <h3 className="font-heading font-bold text-3xl lg:text-4xl tracking-tight">{demo.store}</h3>
            <p className="mt-2 text-lg leading-relaxed max-w-md">{demo.note}</p>
            <ul className="mt-6 grid grid-cols-3 gap-3 max-w-md">
              {demo.products.slice(0, 3).map((p) => (
                <li key={p.id}>
                  <img src={p.imageUrl} alt="" width={320} height={400} loading="lazy" className="w-full aspect-[4/5] object-cover rounded-lg" />
                  <p className="mt-2 text-sm leading-snug">{p.name}</p>
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <CreateButton to={`/registro?diseno=${demo.key}`} tone={demo.dark ? 'lime' : 'dark'}>Quiero una tienda como esta</CreateButton>
              <Link to={`/ejemplos/${demo.key}`} onClick={() => track('ver_ejemplo')} className="inline-flex items-center justify-center min-h-[52px] px-6 rounded-lg border-2 border-current font-heading font-semibold">
                Entrar a la tienda
              </Link>
            </div>
            <p className="mt-4 text-[15px] opacity-80 max-w-md">
              {demo.studio
                ? `Usa un diseño de BIZLY STUDIO, del plan ${PLAN_FEATURES.negocio.label}. Puedes empezar gratis con una plantilla parecida.`
                : 'Usa una plantilla que viene en el plan Gratis.'}{' '}
              Es un negocio inventado.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Studio() {
  return (
    <section className="bg-bizly-dark text-white py-14 lg:py-24 overflow-hidden">
      <div className={`${WRAP} lg:flex items-end justify-between gap-16`}>
        <h2 className={`${H2} max-w-xl`}>Y si quieres que nadie más tenga una igual, está Studio.</h2>
        <p className="mt-4 lg:mt-0 text-lg text-white/75 leading-relaxed max-w-md">
          Ocho diseños para partir. Mueves secciones, cambias letras, fondos y movimiento, y ves cada cambio antes de publicarlo. Incluido en el plan{' '}
          {PLAN_FEATURES.negocio.label}.
        </p>
      </div>
      <ul className="mt-9 lg:mt-12 flex gap-4 lg:gap-5 overflow-x-auto no-scrollbar snap-x px-5 sm:px-6 lg:px-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))] scroll-px-5 sm:scroll-px-6 lg:scroll-px-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))]">
        {PRESETS.map((p) => (
          <li key={p.key} className="snap-start shrink-0 w-[190px] lg:w-[230px]">
            <img src={`/plantillas/${p.key}.webp`} alt={`Diseño ${p.label} de Studio`} width={468} height={912} loading="lazy" className="w-full aspect-[4/6.4] object-cover object-top rounded-lg" />
            <p className="mt-3 font-heading font-semibold">{p.label}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Lleva a /app, donde se instala. */
function OnYourPhone() {
  return (
    <section className="overflow-hidden">
      <div className={`${WRAP} grid md:grid-cols-[1.2fr_1fr] gap-9 lg:gap-16 items-center`}>
        <div className="pt-14 md:py-20 lg:py-28">
          <h2 className={H2}>Atiende tu tienda desde una app</h2>
          <p className="mt-4 text-lg text-black/70 leading-relaxed max-w-md">
            Instala Bizly Store en tu celular y ten tus pedidos, tus productos y tu enlace a un toque. Gratis, en Android y iPhone.
          </p>
          <Link to="/app" className="mt-7 w-full sm:w-auto inline-flex items-center justify-center gap-3 min-h-[56px] pl-4 pr-7 rounded-lg bg-bizly-dark text-white font-heading font-semibold hover:bg-black">
            <img src="/icon-app-192.png" alt="" width={32} height={32} loading="lazy" className="w-8 h-8 rounded-lg ring-1 ring-white/25" />
            Instalar la app
          </Link>
        </div>
        <div className="h-[330px] md:h-[480px] overflow-hidden md:self-end">
          <div className="w-[250px] lg:w-[290px] mx-auto rounded-[2.1rem] bg-black p-[7px]">
            <img src="/demos/app-pedidos.webp" alt="Pedidos de una tienda de ejemplo en la app" width={780} height={1688} loading="lazy" className="block w-full h-auto rounded-[1.7rem]" />
          </div>
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  const rows = PLAN_ORDER.flatMap((key, from) => PLAN_FEATURES[key].adds.map((text) => ({ text, from })));
  return (
    <section id="planes" className="py-14 lg:py-24 scroll-mt-0 bg-[#F3F5EE]">
      <div className={WRAP}>
        <h2 className={H2}>Empieza en $0. Sube cuando te quede chica.</h2>
        <p className="mt-4 text-lg text-black/70 max-w-xl">Paga por mes, o el año completo por lo que cuestan {YEAR_COSTS_MONTHS} meses. Nada se renueva ni se cobra solo.</p>
        <div className="mt-9 lg:mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-px bg-black/15 border border-black/15 rounded-xl overflow-hidden">
          {PLAN_ORDER.map((key) => {
            const p = PLAN_FEATURES[key];
            const { limits, adds, from } = planIncludes(key);
            const free = key === 'gratis';
            return (
              <article key={key} className={`p-6 flex flex-col ${free ? 'bg-bizly-dark text-white' : 'bg-white'}`}>
                <h3 className="font-heading font-bold text-xl">{p.label}</h3>
                <p className={`mt-1 min-h-[2.8em] leading-snug ${free ? 'text-white/75' : 'text-black/65'}`}>{p.tagline}</p>
                <p className="mt-3 font-heading font-bold text-[2.6rem] leading-none tracking-tight">
                  ${p.monthlyPrice} <span className="text-base font-medium tracking-normal">MXN{p.monthlyPrice ? ' al mes' : ''}</span>
                </p>
                {!free && (
                  <p className="mt-2 text-[15px] leading-snug">
                    o ${planPrice(key, 12).toLocaleString('es-MX')} al año: <strong className="text-bizly-green">ahorras ${yearSaving(key)}</strong>
                  </p>
                )}
                <ul className="mt-5 space-y-2 text-[15px] flex-1">
                  {from && <li className="font-semibold">Todo lo de {from}, y además:</li>}
                  {[...limits, ...adds].map((t) => (
                    <li key={t} className="flex gap-2.5">
                      <Check className={free ? 'text-bizly-lime' : 'text-bizly-green'} />
                      {t}
                    </li>
                  ))}
                </ul>
                <CreateButton tone={free ? 'lime' : 'line'} className="mt-6 !px-3">{free ? 'Crear mi tienda gratis' : 'Empezar gratis'}</CreateButton>
              </article>
            );
          })}
        </div>
        <p className="mt-5 text-black/70 max-w-3xl">
          Todas empiezan en Gratis. Al subir tus primeros {TRIAL_PRODUCTS} productos desbloqueas {TRIAL_DAYS} días del diseño{' '}
          {PLAN_FEATURES[TRIAL_PLAN].label}, con tus {PLAN_FEATURES.gratis.maxProducts} productos, sin tarjeta.
        </p>
        <details className="group mt-8">
          <summary className="inline-flex items-center gap-2 cursor-pointer list-none [&::-webkit-details-marker]:hidden font-heading font-semibold text-lg underline underline-offset-[6px]">
            Comparar los planes punto por punto
          </summary>
          <table className="mt-6 w-full text-left text-[14px] sm:text-[15px] bg-white border border-black/15">
            <thead>
              <tr className="border-b-2 border-bizly-ink">
                <th scope="col" className="p-2.5 sm:p-4 font-heading font-semibold">Incluye</th>
                {PLAN_ORDER.map((k) => (
                  <th key={k} scope="col" className="py-3 px-0.5 sm:p-4 text-center font-heading font-semibold text-[11px] sm:text-[15px]">{PLAN_FEATURES[k].label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {([['Productos', 'maxProducts'], ['Fotos por producto', 'maxPhotos']] as const).map(([label, field]) => (
                <tr key={label} className="border-b border-black/10">
                  <th scope="row" className="p-2.5 sm:p-4 font-normal">{label}</th>
                  {PLAN_ORDER.map((k) => <td key={k} className="px-0.5 text-center font-semibold tabular-nums">{PLAN_FEATURES[k][field]}</td>)}
                </tr>
              ))}
              {rows.map((r) => (
                <tr key={r.text} className="border-b border-black/10 last:border-0">
                  <th scope="row" className="p-2.5 sm:p-4 font-normal">{r.text}</th>
                  {PLAN_ORDER.map((k, i) => (
                    <td key={k} className="px-0.5 text-center">
                      {i >= r.from ? <Check className="inline text-bizly-green" label="Sí" /> : <span className="text-black/35"><span aria-hidden>–</span><span className="sr-only">No</span></span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </div>
    </section>
  );
}

function Check({ className = '', label }: { className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 16 16" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={`w-4 h-4 mt-[3px] shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="2.4">
      <path d="M2.8 8.6l3.3 3.3 7-7.4" />
    </svg>
  );
}

function Close() {
  return (
    <section className="bg-bizly-lime text-bizly-dark" data-crear>
      <div className={`${WRAP} py-16 lg:py-24`}>
        <h2 className="font-heading font-bold tracking-[-0.03em] leading-[1.02] text-[2.6rem] sm:text-6xl lg:text-7xl max-w-4xl">Hoy puedes mandar el enlace de tu tienda.</h2>
        <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-7">
          <CreateButton tone="dark" className="text-lg !px-9" />
          <p className="font-medium">Nombre, WhatsApp y una foto. Con eso empiezas.</p>
        </div>
      </div>
    </section>
  );
}
