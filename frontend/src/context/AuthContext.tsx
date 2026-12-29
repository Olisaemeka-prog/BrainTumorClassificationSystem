import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { setUnauthorizedHandler } from '../services/api';
import {
  fetchCurrentUser,
  loginUser,
  registerUser,
} from '../services/authService';
import type {
  LoginRequest,
  RegisterRequest,
  RegisterResponse,
  UserProfile,
} from '../types/auth';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from '../utils/storage';
import { AuthContext } from './authContextValue';

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [isLoading, setIsLoading] = useState<boolean>(
    () => getStoredToken() !== null,
  );

  const logout = useCallback(() => {
    clearStoredToken();
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      logout();
      return;
    }

    const currentUser = await fetchCurrentUser();
    setUser(currentUser);
  }, [logout]);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [logout]);

  useEffect(() => {
    let isMounted = true;

    async function bootstrapSession() {
      const existingToken = getStoredToken();
      if (!existingToken) {
        if (isMounted) {
          setIsLoading(false);
        }
        return;
      }

      try {
        const currentUser = await fetchCurrentUser();
        if (isMounted) {
          setToken(existingToken);
          setUser(currentUser);
        }
      } catch {
        if (isMounted) {
          clearStoredToken();
          setToken(null);
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void bootstrapSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (payload: LoginRequest) => {
    const response = await loginUser(payload);
    setStoredToken(response.token);
    setToken(response.token);
    setUser(response.user);
  }, []);

  const register = useCallback(
    async (payload: RegisterRequest): Promise<RegisterResponse> => {
      return registerUser(payload);
    },
    [],
  );

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isLoading,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, token, isLoading, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
