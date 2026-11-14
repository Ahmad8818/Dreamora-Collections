import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { ToastProvider } from '@/components/common/Toast';
import { AuthProvider } from '@/features/auth/AuthContext';
import { AppRouter } from '@/routes/AppRouter';

/**
 * Provider stack (outermost first):
 *  - QueryClientProvider: TanStack Query cache for all API hooks.
 *  - ToastProvider: single notification surface (used by API hooks + forms).
 *  - AuthProvider: session bootstrap + login/logout, wraps the router so
 *    RequireAdmin/Login can read it.
 */
export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
