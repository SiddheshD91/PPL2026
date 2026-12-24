import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '../components/ProtectedRoute/ProtectedRoute';
import { ROUTES } from '../config/routes';
import RedirectHandler from './RedirectHandler';

const PlayerRegistration = lazy(() => import('../pages/PlayerRegistration/PlayerRegistration'));
const AdminLogin = lazy(() => import('../pages/AdminLogin/AdminLogin'));
const AdminHome = lazy(() => import('../pages/AdminHome/AdminHome'));
const AdminDashboard = lazy(() => import('../pages/AdminDashboard/AdminDashboard'));
const PlayersListPage = lazy(() => import('../pages/PlayersListPage/PlayersListPage'));
const PlayerDetailPage = lazy(() => import('../pages/PlayerDetailPage/PlayerDetailPage'));
const CategoryDetailPage = lazy(() => import('../pages/CategoryDetailPage/CategoryDetailPage'));
const PlayerEditPage = lazy(() => import('../pages/PlayerEditPage/PlayerEditPage'));

const AppRouter = () => (
  <BrowserRouter basename={import.meta.env.BASE_URL}>
    <RedirectHandler />
    <Suspense
      fallback={
        <div role="status" style={{ padding: 24 }}>
          Loading...
        </div>
      }
    >
      <Routes>
        <Route path={ROUTES.registration} element={<PlayerRegistration />} />
        <Route path={ROUTES.login} element={<AdminLogin />} />
        <Route
          element={
            <ProtectedRoute>
              <Outlet />
            </ProtectedRoute>
          }
        >
          <Route path={ROUTES.admin} element={<Navigate to={ROUTES.home} replace />} />
          <Route path={ROUTES.home} element={<AdminHome />} />
          <Route path={ROUTES.dashboard} element={<AdminDashboard />} />
          <Route path={ROUTES.players} element={<PlayersListPage />} />
          <Route path={ROUTES.player} element={<PlayerDetailPage />} />
          <Route path={ROUTES.editPlayer} element={<PlayerEditPage />} />
          <Route path={ROUTES.category} element={<CategoryDetailPage />} />
        </Route>
        <Route path="*" element={<Navigate to={ROUTES.registration} replace />} />
      </Routes>
    </Suspense>
  </BrowserRouter>
);

export default AppRouter;
