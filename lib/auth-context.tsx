'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  instructorAuthApi,
  clearStoredAuth,
  getStoredTokens,
  getStoredUser,
  setStoredTokens,
  setStoredUser,
} from './api';

export interface InstructorUser {
  id?: string;
  displayName?: string;
  name?: string;
  roles?: string[];
  [key: string]: unknown;
}

interface AuthContextValue {
  user: InstructorUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  loginWithTokens: (accessToken: string, refreshToken: string, user: InstructorUser) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<InstructorUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const { accessToken } = getStoredTokens();
    const storedUser = getStoredUser<InstructorUser>();
    if (accessToken && storedUser) {
      setUser(storedUser);
    } else if (pathname !== '/login') {
      router.replace('/login');
    }
    setIsLoading(false);
  }, [pathname, router]);

  const loginWithTokens = useCallback(
    (accessToken: string, refreshToken: string, nextUser: InstructorUser) => {
      setStoredTokens(accessToken, refreshToken);
      setStoredUser(nextUser);
      setUser(nextUser);
      router.replace('/');
    },
    [router]
  );

  const logout = useCallback(async () => {
    const { refreshToken } = getStoredTokens();
    try {
      await instructorAuthApi.logout(refreshToken);
    } catch {
      // ignore
    } finally {
      clearStoredAuth();
      setUser(null);
      router.replace('/login');
    }
  }, [router]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        loginWithTokens,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
