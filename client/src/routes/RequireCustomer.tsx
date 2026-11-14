import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { useAuth } from '../features/auth/AuthContext';
import { FullScreenLoader } from '../components/common/Spinner';

/**
 * Route guard for the customer-only storefront areas (checkout, orders,
 * account, addresses). While the silent refresh is in flight we show a splash
 * loader (so a logged-in customer who reloads is not flashed to the login
 * page). Once resolved, an unauthenticated visitor is sent to /login with the
 * attempted path in state so login can return them here. Any authenticated
 * customer passes — there is no role check (that is an admin-app concern; the
 * server guards its own routes regardless).
 */
export function RequireCustomer() {
  const { user, bootstrapping } = useAuth();
  const location = useLocation();

  if (bootstrapping) {
    return <FullScreenLoader label="Restoring session" />;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return <Outlet />;
}
