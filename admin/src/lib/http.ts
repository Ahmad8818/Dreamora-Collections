import type { AxiosRequestConfig } from 'axios';
import type { ApiSuccessResponse } from '@dreamora/shared';
import { api } from './axios';

/**
 * Thin typed wrappers around the shared axios instance. Every server success
 * response is the `{ success, data, message }` envelope, so these unwrap
 * `.data.data` once and hand callers just the payload `T`. Query/mutation
 * hooks use these instead of repeating the envelope unwrap everywhere.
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
