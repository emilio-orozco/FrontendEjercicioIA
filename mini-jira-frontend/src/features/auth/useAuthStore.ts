// src/features/auth/useAuthStore.ts
// Zustand: sesión del usuario, access token y logout

import { create } from 'zustand';
import type { User } from '@/types/api';

interface AuthState {
  currentUser: User | null;
  accessToken: string | null;
  setSession: (user: User, accessToken: string, refreshToken: string) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  currentUser: null,
  // Inicializa desde localStorage para persistir entre recargas
  accessToken: localStorage.getItem('access_token'),

  setSession: (user, accessToken, refreshToken) => {
    localStorage.setItem('access_token', accessToken);
    localStorage.setItem('refresh_token', refreshToken);
    set({ currentUser: user, accessToken });
  },

  clearSession: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    set({ currentUser: null, accessToken: null });
  },
}));
