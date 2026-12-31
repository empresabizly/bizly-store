import { Suspense, lazy, useEffect, useState } from 'react';
import { INSTALL_STEPS, InstallAction, Steps } from '../components/InstallApp';
import { track } from '../growth/metrics';
import { CreateButton, FaqList, SiteFooter, SiteHeader } from '../marketing/parts';
import { Device, registerWorker, useInstall } from '../utils/install';
import { APP_FAQ, APP_PAGE } from '../marketing/app';

const QrCode = lazy(() => import('../components/QrCode'));
const H2 = 'font-heading font-bold tracking-tight text-3xl lg:text-5xl leading-[1.1]';

const SCREENS = [
  { src: 'pedidos', title: 'Pedidos', text: 'Quién pidió, qué quiere y en qué va cada uno.' },
  { src: 'productos', title: 'Productos', text: 'Toma la foto, ponle precio y publícalo ahí mismo.' },
  { src: 'inicio', title: 'Tu tienda', text: 'Tus ventas y tu enlace, listos para compartir.' },
];

export default function AppPage() {
  const app = useInstall();
  const [picked, setPicked] = useState<Device | null>(null);
  const device = picked || app?.device || 'android';
  useEffect(() => {
    track('visita');
    registerWorker();
    document.title = APP_PAGE.title;
    window.scrollTo(0, 0);
  }, []);
  return (
    <div className="bg-white text-bizly-ink overflow-x-clip">
      <SiteHeader />
      <main>
        <section className="bg-bizly-dark text-white overflow-hidden">
          <div className="max-w-6xl mx-auto px-5 sm:px-6 grid md:grid-cols-[1.2fr_1fr] gap-10 lg:gap-16">
            <div className="pt-7 md:py-16 lg:py-24 self-center">
              <div className="flex items-center gap-4">
                <img src="/icon-app-192.png" alt="" width={72} height={72} className="w-[72px] h-[72px] rounded-[18px] ring-1 ring-white/25" />
                <p className="leading-snug"><strong className="block font-heading text-xl">Bizly Store</strong><span className="text-white/70">Gratis, de Bizly Studio</span></p>
              </div>
              <h1 className="mt-6 font-heading font-bold tracking-[-0.03em] leading-[1.03] text-[2.6rem] sm:text-6xl">{APP_PAGE.h1}</h1>
              <p className="mt-4 text-lg lg:text-xl text-white/80 leading-relaxed max-w-lg">{APP_PAGE.intro}</p>
              <div className="mt-7 text-lg">
                {app?.device === 'computadora' && !app.installed && (
                  <div className="mb-6 flex items-center gap-5">
                    <div className="w-32 h-32 shrink-0 bg-white rounded-lg p-2 text-black">
                      <Suspense fallback={null}><QrCode text={`${window.location.origin}/app`} label="Código para abrir esta página en tu celular" /></Suspense>
                    </div>
                    <p className="max-w-[16rem]">Apunta la cámara de tu celular a este código para instalarla ahí.</p>
                  </div>
                )}
                <InstallAction />
              </div>
            </div>
            <div className="h-[340px] md:h-auto md:pt-16 overflow-hidden">
              <Frame src="pedidos" alt="Pedidos de Miga Dulce, una tienda de ejemplo, en la app" className="w-[260px] lg:w-[300px] mx-auto" />
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-5 sm:px-6 py-14 lg:py-24">
          <h2 className={`${H2} max-w-2xl`}>Tu negocio, siempre a la mano</h2>
          <ul className="mt-9 flex gap-5 lg:gap-10 overflow-x-auto no-scrollbar snap-x -mx-5 px-5 sm:mx-0 sm:px-0 scroll-px-5 sm:grid sm:grid-cols-3">
            {SCREENS.map((s) => (
              <li key={s.src} className="snap-start shrink-0 w-[230px] sm:w-auto">
                <img src={`/demos/app-${s.src}.webp`} alt="" width={780} height={1688} loading="lazy" className="w-full aspect-[3/4.4] object-cover object-top rounded-xl border border-black/15" />
                <h3 className="mt-4 font-heading font-bold text-xl">{s.title}</h3>
                <p className="mt-1 text-black/70">{s.text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-black/60">Pantallas de una tienda de ejemplo.</p>
        </section>

        <section id="pasos" className="bg-bizly-lime text-bizly-dark scroll-mt-0">
          <div className="max-w-6xl mx-auto px-5 sm:px-6 py-14 lg:py-20 grid md:grid-cols-2 gap-8 lg:gap-16">
            <h2 className={H2}>¿No te salió el botón? Hazlo así</h2>
            <div>
              <div role="group" aria-label="Tu aparato" className="grid grid-cols-3 border-2 border-bizly-dark rounded-lg overflow-hidden">
                {(Object.keys(INSTALL_STEPS) as Device[]).map((d) => (
                  <button key={d} onClick={() => setPicked(d)} aria-pressed={device === d} className={`min-h-[48px] px-1 font-heading font-semibold text-[15px] ${device === d ? 'bg-bizly-dark text-white' : ''}`}>
                    {INSTALL_STEPS[d].label}
                  </button>
                ))}
              </div>
              <div className="mt-6 text-lg font-medium"><Steps device={device} /></div>
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-5 sm:px-6 py-14 lg:py-24 grid lg:grid-cols-[1fr_1.6fr] gap-8 lg:gap-16">
          <div>
            <h2 className={H2}>Antes de instalarla</h2>
            <p className="mt-5 text-lg text-black/70">¿Todavía no tienes tu tienda?</p>
            <CreateButton tone="dark" className="mt-3" />
          </div>
          <FaqList items={APP_FAQ} />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

export function Frame({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  return (
    <div className={`rounded-[2.1rem] bg-black p-[7px] ring-1 ring-white/20 ${className}`}>
      <img src={`/demos/app-${src}.webp`} alt={alt} width={780} height={1688} className="block w-full h-auto rounded-[1.7rem]" />
    </div>
  );
}
