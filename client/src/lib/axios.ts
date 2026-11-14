import axios, { AxiosError } from 'axios';
import type { InternalAxiosRequestConfig } from 'axios';
import type { ApiSuccessResponse } from '@dreamora/shared';
import { getAccessToken, setAccessToken, notifyUnauthorized } from './authToken';

/**
 * Single axios instance for the storefront — every API call goes through this
 * file. Do not create a second axios instance elsewhere.
 *
 * Auth wiring (Phase 9 — mirrors the admin app):
 *  - Request: attach `Authorization: Bearer <token>` from the in-memory token
 *    holder (authToken.ts). The token is never read from storage.
 *  - Response: on a 401 (except for the auth endpoints themselves), attempt a
 *    single-flight refresh via the httpOnly cookie, then retry the original
 *    request once. Concurrent 401s all await the same refresh promise so we
 *    never fire N parallel refreshes. If refresh fails, the session is cleared
 *    and the app is notified to redirect to /login.
 *
 * Guest browsing (Phase 8) still works: public endpoints send no token and
 * never 401, so the refresh flow only ever engages for the authenticated
 * customer areas (checkout, orders, account, addresses).
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api',
  withCredentials: true,
});

interface RetriableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

// Requests to these paths must never trigger the refresh-and-retry flow:
// login/refresh failing is a real auth failure, and refreshing around logout
// would loop.
const AUTH_PATHS = ['/auth/login', '/auth/refresh', '/auth/logout'];

let refreshPromise: Promise<string> | null = null;

async function runRefresh(): Promise<string> {
  const res = await api.post<ApiSuccessResponse<{ accessToken: string }>>('/auth/refresh');
  const token = res.data.data.accessToken;
  setAccessToken(token);
  return token;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
    const status = error.response?.status;
    const url = original?.url ?? '';
    const isAuthPath = AUTH_PATHS.some((path) => url.includes(path));

    if (status === 401 && original && !original._retry && !isAuthPath) {
      original._retry = true;
      try {
        // Single-flight: the first 401 owns the refresh; the rest await it.
        refreshPromise ??= runRefresh().finally(() => {
          refreshPromise = null;
        });
        const token = await refreshPromise;
        original.headers.set('Authorization', `Bearer ${token}`);
        return await api(original);
      } catch (refreshError) {
        setAccessToken(null);
        notifyUnauthorized();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);
