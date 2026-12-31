import { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { isPlatformHost } from './config/site';
import { findDemo } from './demos/data';
import { PAGES } from './marketing/pages';
import AppPage from './pages/AppPage';
import Guide from './pages/Guide';
import Landing from './pages/Landing';
import { Privacy, Refunds, Terms } from './pages/Legal';

// La portada y las guías van en el archivo principal. La tienda y el panel se
// descargan aparte: quien compra no carga el panel, y quien llega de Google no carga Firebase.
const Store = lazy(() => import('./pages/Store'));
const Panel = lazy(() => import('./Panel'));

/** Entrada: decide si esta dirección es la plataforma o el dominio propio de una tienda. */
export default function App() {
  const [slug, setSlug] = useState<string | null | undefined>(isPlatformHost() ? null : undefined);

  useEffect(() => {
    if (slug !== undefined) return;
    import('./context/AuthContext')
      .then((m) => m.getSlugByDomain(window.location.hostname))
      .then(setSlug)
      .catch(() => setSlug(null));
  }, [slug]);

  if (slug === undefined) return null;
  return (
    <BrowserRouter>
      <Suspense fallback={null}>{slug ? <Store slug={slug} base="" /> : <Platform />}</Suspense>
    </BrowserRouter>
  );
}

/** Direcciones con cuenta. Se separan aquí y no con <Route>: el panel tiene sus propias rutas completas. */
const ACCOUNT = /^\/(registro|login|onboarding|dashboard)(\/|$)/;

function Platform() {
  const { pathname } = useLocation();
  if (ACCOUNT.test(pathname)) return <Panel />;
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      {PAGES.map((p) => (
        <Route key={p.slug} path={`/${p.slug}`} element={<Guide page={p} />} />
      ))}
      <Route path="/app" element={<AppPage />} />
      <Route path="/privacidad" element={<Privacy />} />
      <Route path="/terminos" element={<Terms />} />
      <Route path="/devoluciones" element={<Refunds />} />
      <Route path="/ejemplos/*" element={<StoreRoute prefix="/ejemplos" />} />
      <Route path="/tienda/*" element={<StoreRoute prefix="/tienda" />} />
      {/* Enlace corto: va al final; las direcciones de la plataforma tienen prioridad. */}
      <Route path="/:slug/*" element={<StoreRoute prefix="" />} />
    </Routes>
  );
}

function StoreRoute({ prefix }: { prefix: string }) {
  const slug = decodeURIComponent(useLocation().pathname.slice(prefix.length + 1).split('/')[0]);
  const demo = prefix === '/ejemplos' ? findDemo(slug) : undefined;
  // Un ejemplo que no existe no debe buscarse como tienda.
  if (prefix === '/ejemplos' && !demo) return <Landing />;
  return <Store key={prefix + slug} slug={demo ? demo.business.id : slug} base={`${prefix}/${slug}`} demo={demo} />;
}
