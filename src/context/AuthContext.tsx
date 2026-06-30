import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import { User } from '../types';
import { apiClient } from '../services/api.client';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, role: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Check if token exists on mount and restore session
  useEffect(() => {
    async function restoreSession() {
      const token = localStorage.getItem('community_saver_token');
      if (token) {
        try {
          const res = await apiClient.get('/api/auth/me');
          if (res.data && res.data.user) {
            setUser(res.data.user);
          }
        } catch (err) {
          console.error('Session restoration failed', err);
          localStorage.removeItem('community_saver_token');
        }
      }
      setIsLoading(false);
    }
    restoreSession();
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await apiClient.post('/api/auth/login', { email, password });
      if (res.data && res.data.token) {
        localStorage.setItem('community_saver_token', res.data.token);
        setUser(res.data.user);
      }
    } catch (err: any) {
      setIsLoading(false);
      throw new Error(err.response?.data?.error || 'Login failed');
    }
    setIsLoading(false);
  };

  const register = async (name: string, email: string, password: string, role: string, cityId?: string, regionId?: string, departmentId?: string) => {
    setIsLoading(true);
    try {
      const res = await apiClient.post('/api/auth/register', { name, email, password, role, cityId, regionId, departmentId });
      if (res.data && res.data.token) {
        localStorage.setItem('community_saver_token', res.data.token);
        setUser(res.data.user);
      }
    } catch (err: any) {
      setIsLoading(false);
      throw new Error(err.response?.data?.error || 'Registration failed');
    }
    setIsLoading(false);
  };

  const logout = () => {
    localStorage.removeItem('community_saver_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuthContext must be used within an AuthProvider');
  return context;
};

