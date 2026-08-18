import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { BootCheck } from '@/pages/BootCheck';

/**
 * Route table for the admin app. Real module routes (Products, Orders,
 * Payment Verification, ...) are added starting Phase 5.
 */
const router = createBrowserRouter([
  {
    path: '/',
    element: <BootCheck />,
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
