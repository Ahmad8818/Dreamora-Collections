/**
 * In-memory access-token holder for the storefront. The access token is
 * deliberately NOT persisted (no localStorage) — it lives only for the tab's
 * lifetime and is re-obtained via the httpOnly refresh cookie on reload (see
 * AuthContext bootstrap). This module is the single synchronous source the
 * axios request interceptor reads, decoupled from React state so interceptors
 * never close over a stale value. Ported from the admin app (same security
 * model, CLAUDE.md §8/§20).
 */
let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

/**
 * The axios response interceptor calls this when a refresh attempt fails and
 * the session is truly dead. AuthContext registers a handler that clears the
 * user, so `RequireCustomer` can bounce to /login. Kept here (not in React) so
 * the interceptor has a stable, import-time reference.
 */
type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(fn: UnauthorizedHandler | null): void {
  unauthorizedHandler = fn;
}

export function notifyUnauthorized(): void {
  unauthorizedHandler?.();
}
