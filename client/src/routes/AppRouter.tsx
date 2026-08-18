import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { BootCheck } from '@/pages/BootCheck';

/**
 * Route table for the storefront. Real pages (Home, Shop, Product, Cart,
 * Checkout, Account, ...) are added starting Phase 8.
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
