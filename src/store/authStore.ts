import { create } from 'zustand';
import { setToken, setRefreshToken, setUser, removeToken, getUser } from '../utils/storage';
import api from '../utils/api';

interface User {
  _id: string;
  email: string;
  name: string;
  role: 'recruiter' | 'candidate';
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  initialized: boolean;
  login: (email: string, password: string) => Promise<void>;
  googleLogin: (idToken: string, role: 'recruiter' | 'candidate') => Promise<void>;
  register: (data: { email: string; password: string; name: string; role: string }) => Promise<void>;
  logout: () => void;
  initialize: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  initialized: false,

  initialize: () => {
    const user = getUser();
    if (user) {
      set({ user, isAuthenticated: true, initialized: true });
    } else {
      set({ initialized: true });
    }
  },

  login: async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    const { user, token, refreshToken } = response.data.data;
    
    setToken(token);
    setRefreshToken(refreshToken);
    setUser(user);
    set({ user, isAuthenticated: true });
  },

  googleLogin: async (idToken: string, role: 'recruiter' | 'candidate') => {
    try {
      const response = await api.post('/auth/google', { idToken, role });
      const { user, token, refreshToken } = response.data.data;
      setToken(token);
      setRefreshToken(refreshToken);
      setUser(user);
      set({ user, isAuthenticated: true });
    } catch (error: any) {
      // Re-throw with better error message
      if (error.code === 'ERR_NETWORK' || error.message?.includes('ERR_CONNECTION_REFUSED')) {
        throw new Error('Cannot connect to server. Please ensure the backend is running.');
      }
      throw error;
    }
  },

  register: async (data) => {
    const response = await api.post('/auth/register', data);
    const { user, token, refreshToken } = response.data.data;
    
    setToken(token);
    setRefreshToken(refreshToken);
    setUser(user);
    set({ user, isAuthenticated: true });
  },

  logout: () => {
    removeToken();
    set({ user: null, isAuthenticated: false });
  },
}));
