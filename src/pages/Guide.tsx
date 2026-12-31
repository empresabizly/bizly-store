import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { findDemo } from '../demos/data';
import { track } from '../growth/metrics';
import { GuidePage, PAGES } from '../marketing/pages';
import { CreateButton, FaqList, Phone, SiteFooter, SiteHeader, StickyCreate } from '../marketing/parts';

/** Página para una búsqueda concreta (contenido en marketing/pages.ts). */
export default function Guide({ page }: { page: GuidePage }) {
  const demo = findDemo(page.demo)!;
  useEffect(() => {
    track('visita');
    document.title = page.title;
    window.scrollTo(0, 0);
  }, [page]);
  return (
    <div className="bg-white text-bizly-ink overflow-x-clip">
      <SiteHeader />
      <main>
        <section style={{ backgroundColor: demo.bg, color: demo.dark ? '#fff' : undefined }} data-crear className="overflow-hidden">
          <div className="max-w-6xl mx-auto px-5 sm:px-6 grid md:grid-cols-[1.35fr_1fr] gap-8 lg:gap-16">
            <div className="py-11 lg:py-20 self-center">
              <h1 className="font-heading font-bold tracking-tight leading-[1.05] text-[2.5rem] sm:text-5xl lg:text-6xl">{page.h1}</h1>
              <p className="mt-5 text-lg lg:text-xl leading-relaxed max-w-xl">{page.intro}</p>
              <div className="mt-7 flex flex-col sm:flex-row gap-3 sm:gap-6 sm:items-center">
                <CreateButton to={`/registro?diseno=${demo.key}`} tone={demo.dark ? 'lime' : 'dark'} />
                <Link to={`/ejemplos/${demo.key}`} className="py-2 text-center font-medium underline underline-offset-[6px]">Entrar a una tienda de ejemplo</Link>
              </div>
            </div>
            <div className="h-[330px] md:h-auto md:pt-14 overflow-hidden">
              <Phone demo={demo.key} eager alt={`${demo.store}, tienda de ejemplo`} className="w-[250px] lg:w-[290px] mx-auto" />
            </div>
          </div>
        </section>
        <article className="max-w-3xl mx-auto px-5 sm:px-6 py-12 lg:py-20 space-y-12 text-lg leading-relaxed">
          {page.blocks.map((b) => (
            <section key={b.h}>
              <h2 className="font-heading font-bold text-2xl lg:text-3xl tracking-tight leading-tight">{b.h}</h2>
              {b.p?.map((t) => <p key={t} className="mt-4 text-black/75">{t}</p>)}
              {b.list && (
                <ul className="mt-4 border-t border-black/15">
                  {b.list.map((t) => <li key={t} className="py-3 border-b border-black/15 text-black/75">{t}</li>)}
                </ul>
              )}
            </section>
          ))}
          <section>
            <h2 className="font-heading font-bold text-2xl lg:text-3xl tracking-tight mb-5">Preguntas frecuentes</h2>
            <FaqList items={page.faq} />
          </section>
        </article>
        <section className="bg-bizly-lime text-bizly-dark" data-crear>
          <div className="max-w-6xl mx-auto px-5 sm:px-6 py-12 lg:py-16 md:flex items-center justify-between gap-12">
            <h2 className="font-heading font-bold text-3xl lg:text-5xl tracking-tight leading-tight max-w-xl">Ármala hoy, gratis y desde tu celular.</h2>
            <CreateButton to={`/registro?diseno=${demo.key}`} tone="dark" className="mt-6 md:mt-0 w-full md:w-auto shrink-0" />
          </div>
        </section>
        <nav aria-label="Otras guías" className="max-w-6xl mx-auto px-5 sm:px-6 py-12">
          <h2 className="font-heading font-semibold text-xl">Sigue leyendo</h2>
          <div className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8">
            {PAGES.filter((p) => p.slug !== page.slug).map((p) => (
              <Link key={p.slug} to={`/${p.slug}`} className="py-3.5 border-b border-black/15 hover:text-bizly-green">{p.h1}</Link>
            ))}
          </div>
        </nav>
      </main>
      <SiteFooter />
      <StickyCreate />
    </div>
  );
}
