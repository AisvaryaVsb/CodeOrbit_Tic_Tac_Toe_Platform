import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../services/api';
import { User, UserProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<User>;
  register: (payload: {
    username: string;
    email: string;
    password: string;
    displayName?: string;
  }) => Promise<User>;
  continueAsGuest: (displayName?: string) => Promise<User>;
  ensureSession: () => Promise<User>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }

    api.auth
      .me()
      .then((res) => {
        setUser(res.user);
      })
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const login = useCallback(async (identifier: string, password: string) => {
    const res = await api.auth.login({ identifier, password });
    setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(
    async (payload: {
      username: string;
      email: string;
      password: string;
      displayName?: string;
    }) => {
      const res = await api.auth.register(payload);
      setStoredToken(res.token);
      setUser(res.user);
      return res.user;
    },
    [],
  );

  const continueAsGuest = useCallback(async (displayName?: string) => {
    const res = await api.auth.guest(displayName);
    setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const ensureSession = useCallback(async () => {
    if (user) return user;
    const token = getStoredToken();
    if (token) {
      try {
        const res = await api.auth.me();
        setUser(res.user);
        return res.user;
      } catch {
        setStoredToken(null);
      }
    }
    return continueAsGuest();
  }, [user, continueAsGuest]);

  const updateProfile = useCallback(async (updates: Partial<UserProfile>) => {
    const res = await api.auth.updateProfile(updates);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        continueAsGuest,
        ensureSession,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
