import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [authRequired, setAuthRequired] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const health = await api.health();
        if (active) setAuthRequired(!!health.auth_required);
      } catch { /* backend unreachable; leave authRequired false */ }
      if (getToken()) {
        try {
          const { user: me } = await api.auth.me();
          if (active) setUser(me);
        } catch { setToken(null); }
      }
      if (active) setReady(true);
    })();
    return () => { active = false; };
  }, []);

  const login = useCallback(async (username, password) => {
    const { token, user: me } = await api.auth.login(username, password);
    setToken(token);
    setUser(me);
    return me;
  }, []);

  const logout = useCallback(() => { setToken(null); setUser(null); }, []);

  const value = useMemo(() => ({ ready, authRequired, user, login, logout }), [ready, authRequired, user, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
