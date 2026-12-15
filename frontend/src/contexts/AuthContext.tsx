import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from '../lib/api';
import type {
  AccountPayload,
  LoginPayload,
  PasswordPayload,
  RegisterPayload,
  User,
} from '../types/api';

type AuthStatus = 'loading' | 'ready';

interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  updateAccount: (payload: AccountPayload) => Promise<User>;
  changePassword: (payload: PasswordPayload) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Menjaga identitas pengguna berdasarkan sesi Sanctum (cookie HttpOnly).
 * Tidak ada token yang disimpan di localStorage/sessionStorage.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');

  useEffect(() => {
    let active = true;

    api.auth
      .user()
      .then((current) => {
        if (active) setUser(current);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setStatus('ready');
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    const current = await api.auth.login(payload);
    setUser(current);
    return current;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const current = await api.auth.register(payload);
    setUser(current);
    return current;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const updateAccount = useCallback(async (payload: AccountPayload) => {
    const current = await api.account.update(payload);
    setUser(current);
    return current;
  }, []);

  const changePassword = useCallback(async (payload: PasswordPayload) => {
    await api.account.changePassword(payload);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      login,
      register,
      logout,
      updateAccount,
      changePassword,
    }),
    [user, status, login, register, logout, updateAccount, changePassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error('useAuth harus dipakai di dalam AuthProvider.');
  }

  return context;
}
