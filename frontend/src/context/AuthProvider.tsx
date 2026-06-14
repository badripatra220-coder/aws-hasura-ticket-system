import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { configureSessionExpiredHandler, login as loginRequest, logout as logoutRequest, restoreSession } from '../api/sessionClient';
import type { User } from '../types/domain';
import { AuthContext } from './auth-context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let active = true;
    void restoreSession().then((session) => {
      if (active) setUser(session?.user ?? null);
    }).finally(() => {
      if (active) setInitializing(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => configureSessionExpiredHandler(() => setUser(null)), []);

  const login = useCallback(async (email: string, password: string) => {
    const session = await loginRequest(email, password);
    setUser(session.user);
  }, []);

  const logout = useCallback(async () => {
    await logoutRequest();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, initializing, login, logout }), [user, initializing, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
