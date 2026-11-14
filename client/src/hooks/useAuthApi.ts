import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UpdateProfileInput } from '@dreamora/shared';

import { apiGet, apiPatch } from '../lib/http';
import { queryKeys } from '../lib/queryKeys';
import { useAuth, type CustomerUser } from '../features/auth/AuthContext';
import { useToast } from '../components/common/Toast';
import { normalizeApiError } from '../lib/apiError';

/**
 * Authenticated-customer profile hooks (Phase 9). `GET /auth/me` returns the
 * bare user; the AuthContext already holds identity for the guard/navbar, so
 * this query is only enabled while logged in and gives the Account page a
 * fresh, invalidatable copy. `PATCH /auth/me` updates the editable fields
 * (full name) and refreshes the cached profile.
 */
export function useMe() {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.currentUser(),
    queryFn: () => apiGet<CustomerUser>('/auth/me'),
    enabled: Boolean(user),
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (input: UpdateProfileInput) => apiPatch<CustomerUser>('/auth/me', input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.currentUser() });
      toast.success('Profile updated.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}
