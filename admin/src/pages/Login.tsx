import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema } from '@dreamora/shared';
import type { LoginInput } from '@dreamora/shared';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { normalizeApiError } from '@/lib/apiError';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { FormField } from '@/components/common/FormField';

interface LocationState {
  from?: string;
}

export function Login() {
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '' },
  });

  const redirectTo = (location.state as LocationState | null)?.from ?? '/';

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await auth.login(values.identifier, values.password);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setFormError(normalizeApiError(error).message);
    }
  });

  // Already authenticated (e.g. navigated to /login manually) — skip the form.
  if (auth.user) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <p className="font-display text-3xl tracking-wide text-navy">
            Dreamora <span className="text-gold">Collections</span>
          </p>
          <p className="mt-1 text-sm text-charcoal/60">Admin Panel</p>
        </div>

        <div className="rounded-lg border border-beige bg-white p-8 shadow-sm">
          <h1 className="font-display text-xl text-navy">Sign in</h1>
          <p className="mt-1 text-sm text-charcoal/60">Sign in to manage your store.</p>

          {formError ? (
            <div className="mt-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          ) : null}

          <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
            <FormField
              label="Email or phone"
              htmlFor="identifier"
              error={errors.identifier?.message}
              required
            >
              <Input
                id="identifier"
                type="text"
                autoComplete="username"
                placeholder="you@example.com"
                invalid={Boolean(errors.identifier)}
                {...register('identifier')}
              />
            </FormField>

            <FormField
              label="Password"
              htmlFor="password"
              error={errors.password?.message}
              required
            >
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Your password"
                  invalid={Boolean(errors.password)}
                  className="pr-10"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-charcoal/40 transition-colors hover:text-charcoal"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </FormField>

            <Button type="submit" className="w-full" isLoading={isSubmitting}>
              Sign in
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
