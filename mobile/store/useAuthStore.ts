import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { api, setAuthToken } from '../services/api';

const TOKEN_KEY = 'community_saver_token';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'CITIZEN' | 'REGION_ADMIN' | 'OFFICER' | 'FIELD_WORKER' | 'SUPER_ADMIN';
  cityId?: string;
  regionId?: string;
  departmentId?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  initialize: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (
    name: string,
    email: string,
    password: string,
    role: string,
    cityId?: string,
    regionId?: string,
    departmentId?: string
  ) => Promise<User>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isLoading: true,
  error: null,

  initialize: async () => {
    try {
      const storedToken = await SecureStore.getItemAsync(TOKEN_KEY);
      if (storedToken) {
        setAuthToken(storedToken);
        // Verify token & fetch user profile
        const res = await api.get('/api/auth/me');
        set({ user: res.data.user, token: storedToken, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch (err) {
      console.error('Failed to auto-login on startup', err);
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      setAuthToken(null);
      set({ user: null, token: null, isLoading: false });
    }
  },

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post('/api/auth/login', { email, password });
      const { token, user } = res.data;

      await SecureStore.setItemAsync(TOKEN_KEY, token);
      setAuthToken(token);

      set({ user, token, isLoading: false });
      return user;
    } catch (err: any) {
      const errMsg = err.response?.data?.error || 'Authentication failed. Please check credentials.';
      set({ error: errMsg, isLoading: false });
      throw new Error(errMsg);
    }
  },

  register: async (name, email, password, role, cityId, regionId, departmentId) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post('/api/auth/register', {
        name,
        email,
        password,
        role,
        cityId,
        regionId,
        departmentId,
      });
      const { token, user } = res.data;

      await SecureStore.setItemAsync(TOKEN_KEY, token);
      setAuthToken(token);

      set({ user, token, isLoading: false });
      return user;
    } catch (err: any) {
      const errMsg = err.response?.data?.error || 'Registration failed.';
      set({ error: errMsg, isLoading: false });
      throw new Error(errMsg);
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      setAuthToken(null);
      set({ user: null, token: null, isLoading: false, error: null });
    } catch (err) {
      set({ isLoading: false });
      console.error('Failed to clear secure session', err);
    }
  },
}));
