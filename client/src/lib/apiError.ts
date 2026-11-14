import { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@dreamora/shared';

/**
 * Normalizes any thrown error (Axios, native Error, or unknown) into one
 * predictable shape for the UI. The server's error envelope is
 * `{ success: false, message, errors? }` (CLAUDE.md §9); we surface `message`
 * for a toast and flatten `errors[]` into a `field -> message` map for form
 * fields. Copied from the admin lib so the two apps handle failures the same.
 */

export const FALLBACK_MESSAGE = 'Something went wrong. Please try again.';

export interface NormalizedApiError {
  message: string;
  fieldErrors: Record<string, string>;
  status?: number;
}

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (error instanceof AxiosError) {
    const status = error.response?.status;
    const data = error.response?.data as ApiErrorResponse | undefined;

    const fieldErrors: Record<string, string> = {};
    if (data?.errors) {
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
    return { message: error.message || FALLBACK_MESSAGE, fieldErrors: {} };
  }

  return { message: FALLBACK_MESSAGE, fieldErrors: {} };
}
