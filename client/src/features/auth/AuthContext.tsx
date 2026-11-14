import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import type { RegisterInput } from '@dreamora/shared';

import { apiPost } from '../../lib/http';
import { setAccessToken, setUnauthorizedHandler } from '../../lib/authToken';

/**
 * Customer authentication/session state for the storefront.
 *
 * Security model (CLAUDE.md §8, §20 — same as the admin app):
 *  - The access token lives ONLY in memory (authToken.ts) — never in storage.
 *  - The refresh token is an httpOnly cookie the browser sends automatically;
 *    on load we attempt a silent refresh to restore the session.
 *
 * Unlike the admin app, login does NOT gate on role — any authenticated
 * customer is welcome here. (The admin role gate is an admin-app concern; the
 * server still guards /api/admin regardless.) `register` returns a full session
 * exactly like `login`, so a successful registration auto-logs the customer in.
 */
export interface CustomerUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
}

interface SessionResult {
  user: CustomerUser;
  accessToken: string;
}

interface AuthContextValue {
  user: CustomerUser | null;
  bootstrapping: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CustomerUser | null>(null);
  const [bootstrapping, setBootstrapping] = useState(true);
  const didBootstrap = useRef(false);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  const applySession = useCallback((result: SessionResult) => {
    setAccessToken(result.accessToken);
    setUser(result.user);
  }, []);

  const login = useCallback(
    async (identifier: string, password: string) => {
      const result = await apiPost<SessionResult>('/auth/login', { identifier, password });
      applySession(result);
    },
    [applySession],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      // The server auto-assigns role 'customer' and returns a full session, so
      // a successful registration logs the customer straight in.
      const result = await apiPost<SessionResult>('/auth/register', input);
      applySession(result);
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    try {
      await apiPost<null>('/auth/logout');
    } catch {
      // Drop the local session even if the network call fails.
    } finally {
      clearSession();
    }
  }, [clearSession]);

  // Give the axios interceptor a stable "session is dead" callback so a failed
  // token refresh clears the user and RequireCustomer can bounce to /login.
  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  // Silent bootstrap: the access token is memory-only and lost on reload, so
  // try to restore the session from the httpOnly refresh cookie exactly once.
  useEffect(() => {
    if (didBootstrap.current) return;
    didBootstrap.current = true;

    async function restore() {
      try {
        const result = await apiPost<SessionResult>('/auth/refresh');
        setAccessToken(result.accessToken);
        setUser(result.user);
      } catch {
        // No valid session — remain a guest.
      } finally {
        setBootstrapping(false);
      }
    }

    void restore();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, bootstrapping, login, register, logout }),
    [user, bootstrapping, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
