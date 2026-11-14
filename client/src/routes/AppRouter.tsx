import { createBrowserRouter, RouterProvider } from 'react-router-dom';

import { StoreShell } from '@/components/layout/StoreShell';
import { Home } from '@/pages/Home';
import { Shop } from '@/pages/Shop';
import { ProductDetail } from '@/pages/ProductDetail';
import { Cart } from '@/pages/Cart';
import { Checkout } from '@/pages/Checkout';
import { NotFound } from '@/pages/NotFound';

/**
 * Storefront route table (Phase 8). A single layout route renders the shell
 * (Navbar + Footer + floating cart/WhatsApp + mini-cart drawer) around every
 * page via <Outlet />. The catch-all keeps the shell for unknown paths;
 * `errorElement` covers unexpected route errors. Auth-gated routes (checkout
 * flow, account, orders) arrive in Phase 9.
 */
const router = createBrowserRouter([
  {
    path: '/',
    element: <StoreShell />,
    errorElement: <NotFound />,
    children: [
      { index: true, element: <Home /> },
      { path: 'shop', element: <Shop /> },
      { path: 'shop/:categorySlug', element: <Shop /> },
      { path: 'product/:slug', element: <ProductDetail /> },
      { path: 'cart', element: <Cart /> },
      { path: 'checkout', element: <Checkout /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
