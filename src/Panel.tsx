/** Todo lo que necesita cuenta: registro, creación de la tienda y panel del dueño. */
import { ReactElement, useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import Admin from './pages/Admin';
import Categories from './pages/Categories';
import Coupons from './pages/Coupons';
import Dashboard from './pages/Dashboard';
import DashboardHome from './pages/DashboardHome';
import DesignStudio from './pages/DesignStudio';
import Invite from './pages/Invite';
import Login from './pages/Login';
import Onboarding from './pages/Onboarding';
import Orders from './pages/Orders';
import Plans from './pages/Plans';
import ProductForm from './pages/ProductForm';
import Register from './pages/Register';
import Sales from './pages/Sales';
import SalesNotesSheet from './pages/SalesNotesSheet';
import Settings from './pages/Settings';
import Stats from './pages/Stats';
import StoreLink from './pages/StoreLink';
import Studio from './pages/Studio';
import { registerWorker } from './utils/install';

const PRIVATE: [string, ReactElement][] = [
  ['/onboarding', <Onboarding />],
  ['/dashboard', <DashboardHome />],
  ['/dashboard/productos', <Dashboard />],
  ['/dashboard/productos/:productId', <ProductForm />],
  ['/dashboard/categorias', <Categories />],
  ['/dashboard/pedidos', <Orders />],
  ['/dashboard/cupones', <Coupons />],
  ['/dashboard/estadisticas', <Stats />],
  ['/dashboard/notas-venta', <SalesNotesSheet />],
  ['/dashboard/diseno', <DesignStudio />],
  ['/dashboard/diseno/studio', <Studio />],
  ['/dashboard/enlace', <StoreLink />],
  ['/dashboard/invitar', <Invite />],
  ['/dashboard/plan', <Plans />],
  ['/dashboard/configuracion', <Settings />],
  ['/dashboard/ventas', <Sales />],
  ['/dashboard/admin', <Admin />],
];

export default function Panel() {
  useEffect(registerWorker, []);
  return (
    <AuthProvider>
      <Routes>
        <Route path="/registro" element={<Register />} />
        <Route path="/login" element={<Login />} />
        {PRIVATE.map(([path, page]) => (
          <Route key={path} path={path} element={<ProtectedRoute>{page}</ProtectedRoute>} />
        ))}
      </Routes>
    </AuthProvider>
  );
}
