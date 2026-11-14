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
import { apiPost } from '@/lib/http';
import { setAccessToken, setUnauthorizedHandler } from '@/lib/authToken';

/**
 * Admin authentication/session state.
 *
 * Security model (CLAUDE.md §20, §8):
 *  - The access token lives ONLY in memory (authToken.ts) — never in storage.
 *  - The refresh token is an httpOnly cookie the browser sends automatically;
 *    on load we attempt a silent refresh to restore the session.
 *  - The login endpoint is SHARED with customers, so we gate `role === 'admin'`
 *    here and refuse to store a non-admin session. The server independently
 *    enforces the same rule on every /api/admin route — this gate is only UX.
 */
export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
}

interface SessionResult {
  user: AdminUser;
  accessToken: string;
}

interface AuthContextValue {
  user: AdminUser | null;
  bootstrapping: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const NOT_ADMIN_MESSAGE = 'This account is not authorized for admin access.';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [bootstrapping, setBootstrapping] = useState(true);
  const didBootstrap = useRef(false);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  const login = useCallback(async (identifier: string, password: string) => {
    const result = await apiPost<SessionResult>('/auth/login', { identifier, password });
    if (result.user.role !== 'admin') {
      throw new Error(NOT_ADMIN_MESSAGE);
    }
    setAccessToken(result.accessToken);
    setUser(result.user);
  }, []);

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
  // token refresh clears the user and RequireAdmin can bounce to /login.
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
        if (result.user.role === 'admin') {
          setAccessToken(result.accessToken);
          setUser(result.user);
        }
      } catch {
        // No valid session — remain logged out.
      } finally {
        setBootstrapping(false);
      }
    }

    void restore();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, bootstrapping, login, logout }),
    [user, bootstrapping, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
