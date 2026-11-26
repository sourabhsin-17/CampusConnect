import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, setInMemoryToken } from '../lib/api';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: Record<string, unknown>) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  unreadNotifications: number;
  refreshNotificationsCount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const refreshNotificationsCount = useCallback(async () => {
    try {
      const res = await apiRequest<{ unreadCount: number }>('/api/notifications');
      setUnreadNotifications(res.unreadCount);
    } catch {
      setUnreadNotifications(0);
    }
  }, []);

  const hydrateSession = useCallback(async () => {
    try {
      const data = await apiRequest<{ user: User | null; token: string | null }>('/api/auth/session');
      if (!data.user || !data.token) {
        setInMemoryToken(null);
        setUser(null);
        setUnreadNotifications(0);
        return;
      }
      setInMemoryToken(data.token);
      setUser(data.user);
      const notif = await apiRequest<{ unreadCount: number }>('/api/notifications').catch(() => ({
        unreadCount: 0,
      }));
      setUnreadNotifications(notif.unreadCount);
    } catch {
      setInMemoryToken(null);
      setUser(null);
      setUnreadNotifications(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrateSession();
  }, [hydrateSession]);

  const login = async (email: string, password: string): Promise<User> => {
    const data = await apiRequest<{ user: User; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setInMemoryToken(data.token);
    setUser(data.user);
    await refreshNotificationsCount();
    return data.user;
  };

  const register = async (payload: Record<string, unknown>): Promise<User> => {
    const data = await apiRequest<{ user: User; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setInMemoryToken(data.token);
    setUser(data.user);
    setUnreadNotifications(0);
    return data.user;
  };

  const logout = async (): Promise<void> => {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setInMemoryToken(null);
    setUser(null);
    setUnreadNotifications(0);
  };

  const refreshUser = async (): Promise<void> => {
    await hydrateSession();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        refreshUser,
        unreadNotifications,
        refreshNotificationsCount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
