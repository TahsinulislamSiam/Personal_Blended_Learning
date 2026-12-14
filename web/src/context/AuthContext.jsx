import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, ApiError, tokenStore } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => tokenStore.user.get());
  const [token, setToken] = useState(() => tokenStore.get());
  const [booting, setBooting] = useState(Boolean(tokenStore.get()));

  /** Persist a signed-in session (after verify or login). */
  const adopt = useCallback((payload) => {
    tokenStore.set(payload.token);
    tokenStore.user.set(payload.user);
    setToken(payload.token);
    setUser(payload.user);
    return payload.user;
  }, []);

  const clear = useCallback(() => {
    tokenStore.clear();
    setToken('');
    setUser(null);
  }, []);

  // Confirm the stored token still works when the app boots.
  useEffect(() => {
    let cancelled = false;
    if (!token) {
      setBooting(false);
      return undefined;
    }
    api.auth
      .me()
      .then((data) => {
        if (cancelled) return;
        tokenStore.user.set(data.user);
        setUser(data.user);
      })
      .catch((error) => {
        if (cancelled) return;
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) clear();
      })
      .finally(() => {
        if (!cancelled) setBooting(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(
    async ({ email, password }) => adopt(await api.auth.login({ email, password })),
    [adopt],
  );

  const verify = useCallback(
    async ({ email, code }) => adopt(await api.auth.verify({ email, code })),
    [adopt],
  );

  const register = useCallback((body) => api.auth.register(body), []);

  const value = useMemo(
    () => ({ user, token, booting, register, login, verify, logout: clear, isAuthenticated: Boolean(token && user) }),
    [user, token, booting, register, login, verify, clear],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
