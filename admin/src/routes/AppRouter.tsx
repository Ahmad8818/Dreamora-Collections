import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import { RequireAdmin } from './RequireAdmin';
import { AdminShell } from '@/components/layout/AdminShell';
import { Login } from '@/pages/Login';
import { DashboardPage } from '@/pages/DashboardPage';
import { CategoriesPage } from '@/features/categories/CategoriesPage';
import { ProductsPage } from '@/features/products/ProductsPage';
import { ProductEditPage } from '@/features/products/ProductEditPage';
import { ShippingPage } from '@/features/shipping/ShippingPage';
import { PaymentMethodsPage } from '@/features/payments/PaymentMethodsPage';

/**
 * Route table. `/login` is public; everything else sits behind RequireAdmin
 * (session gate) and renders inside AdminShell. Unknown paths bounce to the
 * dashboard, which itself redirects to /login if unauthenticated.
 */
const router = createBrowserRouter([
  { path: '/login', element: <Login /> },
  {
    element: <RequireAdmin />,
    children: [
      {
        element: <AdminShell />,
        children: [
          { path: '/', element: <DashboardPage /> },
          { path: '/categories', element: <CategoriesPage /> },
          { path: '/products', element: <ProductsPage /> },
          { path: '/products/new', element: <ProductEditPage /> },
          { path: '/products/:id', element: <ProductEditPage /> },
          { path: '/shipping', element: <ShippingPage /> },
          { path: '/payment-methods', element: <PaymentMethodsPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
