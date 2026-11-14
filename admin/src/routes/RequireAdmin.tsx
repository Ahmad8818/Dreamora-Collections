import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';
import { FullScreenLoader } from '@/components/common/Spinner';

/**
 * Route guard for every admin screen. While the silent refresh is in flight we
 * show a splash loader (so a logged-in admin who reloads is not flashed to the
 * login page). Once resolved, anyone who is not an authenticated admin is sent
 * to /login. This is UX only — the server guards /api/admin regardless.
 */
export function RequireAdmin() {
  const { user, bootstrapping } = useAuth();
  const location = useLocation();

  if (bootstrapping) {
    return <FullScreenLoader label="Restoring session" />;
  }

  if (!user || user.role !== 'admin') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
