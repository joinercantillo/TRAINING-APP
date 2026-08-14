import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, clearTokens, getTokens, setTokens } from './api';
import type { User } from './types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; name: string; password: string }) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const refreshingRef = useRef<Promise<void> | null>(null);

  const refresh = useCallback(async () => {
    if (refreshingRef.current) return refreshingRef.current;
    const run = (async () => {
      const { refresh: rt } = getTokens();
      if (!rt) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const data = await api<{ user: User; accessToken: string; refreshToken: string }>('/auth/refresh', {
          method: 'POST',
          body: { refreshToken: rt },
        });
        setTokens(data.accessToken, data.refreshToken);
        setUser(data.user);
      } catch {
        clearTokens();
        setUser(null);
      } finally {
        setLoading(false);
      }
    })();
    refreshingRef.current = run.finally(() => {
      if (refreshingRef.current === run) refreshingRef.current = null;
    });
    return refreshingRef.current;
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await api<{ user: User; accessToken: string; refreshToken: string }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
  }, []);

  const register = useCallback(
    async (d: { email: string; name: string; password: string }) => {
      const data = await api<{ user: User; accessToken: string; refreshToken: string }>('/auth/register', {
        method: 'POST',
        body: d,
      });
      setTokens(data.accessToken, data.refreshToken);
      setUser(data.user);
    },
    []
  );

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
  }, []);

  return <AuthContext.Provider value={{ user, loading, login, register, logout, refresh }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
