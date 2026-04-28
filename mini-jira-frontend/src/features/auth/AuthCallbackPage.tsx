// src/features/auth/AuthCallbackPage.tsx
// Procesa el code OAuth, intercambia por JWT vía API y redirige al tablero

import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from './useAuthStore';
import apiClient from '@/lib/axios';
import type { User } from '@/types/api';

interface CallbackResponse {
  access_token: string;
  refresh_token: string;
  user: User;
}

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');

    if (!code) {
      navigate('/login', { replace: true });
      return;
    }

    apiClient
      .post<CallbackResponse>('/auth/callback', { code })
      .then(({ data }) => {
        setSession(data.user, data.access_token, data.refresh_token);
        navigate('/board', { replace: true });
      })
      .catch(() => navigate('/login', { replace: true }));
  }, [navigate, setSession]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface">
      <p className="text-sm text-on-surface-variant">Iniciando sesión…</p>
    </div>
  );
}
