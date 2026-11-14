import { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@dreamora/shared';

/**
 * Normalizes anything thrown by an API call into a predictable shape the UI
 * can render. The server error envelope is
 * `{ success:false, message, errors?: [{ field?, message }] }` — we surface
 * the top-level `message` for toasts and expose per-field messages so forms
 * can map, e.g., a slug/SKU 409 onto the offending input.
 */
export interface NormalizedApiError {
  message: string;
  fieldErrors: Record<string, string>;
  status?: number;
}

const FALLBACK_MESSAGE = 'Something went wrong. Please try again.';

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (error instanceof AxiosError) {
    const status = error.response?.status;
    const data = error.response?.data as ApiErrorResponse | undefined;

    const fieldErrors: Record<string, string> = {};
    if (data && Array.isArray(data.errors)) {
      for (const item of data.errors) {
        if (item.field) fieldErrors[item.field] = item.message;
      }
    }

    return {
      message: data?.message ?? error.message ?? FALLBACK_MESSAGE,
      fieldErrors,
      status,
    };
  }

  if (error instanceof Error) {
    return { message: error.message, fieldErrors: {} };
  }

  return { message: FALLBACK_MESSAGE, fieldErrors: {} };
}
