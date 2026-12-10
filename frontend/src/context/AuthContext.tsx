import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api, clearToken, getToken, setToken } from '../api/client';
import type { Restaurant, User } from '../types';

interface AuthContextValue {
  user: User | null;
  restaurant: Restaurant | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => void;
  refresh: () => Promise<void>;
  setRestaurant: (restaurant: Restaurant | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const hydrate = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setRestaurant(null);
      return;
    }
    try {
      const data = await api.auth.me();
      setUser(data.user);
      setRestaurant(data.restaurant);
    } catch {
      clearToken();
      setUser(null);
      setRestaurant(null);
    }
  }, []);

  useEffect(() => {
    hydrate().finally(() => setLoading(false));
  }, [hydrate]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await api.auth.login(email, password);
    setToken(data.token);
    setUser(data.user);
    try {
      const me = await api.auth.me();
      setUser(me.user);
      setRestaurant(me.restaurant);
    } catch {
      setRestaurant(null);
    }
    return data.user;
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    setRestaurant(null);
  }, []);

  const refresh = useCallback(async () => {
    await hydrate();
  }, [hydrate]);

  const value = useMemo(
    () => ({ user, restaurant, loading, login, logout, refresh, setRestaurant }),
    [user, restaurant, loading, login, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside an AuthProvider');
  return ctx;
}
