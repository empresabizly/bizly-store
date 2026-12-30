import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useParams } from 'react-router-dom';
import { getSlugByDomain } from './context/AuthContext';
import { isPlatformHost } from './config/site';
import StoreLink from './pages/StoreLink';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Landing from './pages/Landing';
import Register from './pages/Register';
import Login from './pages/Login';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import DashboardHome from './pages/DashboardHome';
import Settings from './pages/Settings';
import Orders from './pages/Orders';
import Categories from './pages/Categories';
import Stats from './pages/Stats';
import Coupons from './pages/Coupons';
import Admin from './pages/Admin';
import SalesNotesSheet from './pages/SalesNotesSheet';
import ProductForm from './pages/ProductForm';
import Store from './pages/Store';
import DesignStudio from './pages/DesignStudio';
import Studio from './pages/Studio';
import Plans from './pages/Plans';
import { Privacy, Terms, Refunds } from './pages/Legal';

function StoreRoute({ prefix }: { prefix: string }) {
  const { slug = '' } = useParams();
  return <Store key={slug} slug={slug} base={`${prefix}/${slug}`} />;
}

/** Entrada: decide si esta dirección es la plataforma o el dominio propio de una tienda. */
export default function App() {
  const [slug, setSlug] = useState<string | null | undefined>(isPlatformHost() ? null : undefined);

  useEffect(() => {
    if (slug !== undefined) return;
    getSlugByDomain(window.location.hostname)
      .then(setSlug)
      .catch(() => setSlug(null));
  }, [slug]);

  if (slug === undefined) return null;
  if (slug) {
    return (
      <BrowserRouter>
        <Store slug={slug} base="" />
      </BrowserRouter>
    );
  }
  return <Platform />;
}

function Platform() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/registro" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/tienda/:slug/*" element={<StoreRoute prefix="/tienda" />} />
          <Route path="/privacidad" element={<Privacy />} />
          <Route path="/terminos" element={<Terms />} />
          <Route path="/devoluciones" element={<Refunds />} />

          <Route
            path="/dashboard/diseno"
            element={
              <ProtectedRoute>
                <DesignStudio />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/diseno/studio"
            element={
              <ProtectedRoute>
                <Studio />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/enlace"
            element={
              <ProtectedRoute>
                <StoreLink />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/plan"
            element={
              <ProtectedRoute>
                <Plans />
              </ProtectedRoute>
            }
          />

          <Route
            path="/onboarding"
            element={
              <ProtectedRoute>
                <Onboarding />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardHome />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/productos"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/categorias"
            element={
              <ProtectedRoute>
                <Categories />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/notas-venta"
            element={
              <ProtectedRoute>
                <SalesNotesSheet />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/admin"
            element={
              <ProtectedRoute>
                <Admin />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/cupones"
            element={
              <ProtectedRoute>
                <Coupons />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/estadisticas"
            element={
              <ProtectedRoute>
                <Stats />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/pedidos"
            element={
              <ProtectedRoute>
                <Orders />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/configuracion"
            element={
              <ProtectedRoute>
                <Settings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/productos/:productId"
            element={
              <ProtectedRoute>
                <ProductForm />
              </ProtectedRoute>
            }
          />
          {/* Enlace corto: va al final; las direcciones de la plataforma tienen prioridad. */}
          <Route path="/:slug/*" element={<StoreRoute prefix="" />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
