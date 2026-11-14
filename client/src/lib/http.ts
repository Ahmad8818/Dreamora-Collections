import type { AxiosRequestConfig } from 'axios';
import type { ApiSuccessResponse } from '@dreamora/shared';

import { api } from './axios';

/**
 * Typed envelope unwrappers. Every server response is
 * `{ success, data, message }` (CLAUDE.md §9); these return `data` directly so
 * callers work with the payload, not the envelope. The response interceptor is
 * intentionally absent in the storefront — every Phase-8 endpoint is public, so
 * there is no access token to attach and no 401→refresh cycle to run (that
 * lands with the customer AuthContext in Phase 9). `withCredentials` on the
 * shared `api` instance still sends the refresh cookie when one exists.
 */

export async function apiGet<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const res = await api.get<ApiSuccessResponse<T>>(url, config);
  return res.data.data;
}

export async function apiPost<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const res = await api.post<ApiSuccessResponse<T>>(url, body, config);
  return res.data.data;
}

export async function apiPatch<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const res = await api.patch<ApiSuccessResponse<T>>(url, body, config);
  return res.data.data;
}

export async function apiDelete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const res = await api.delete<ApiSuccessResponse<T>>(url, config);
  return res.data.data;
}
