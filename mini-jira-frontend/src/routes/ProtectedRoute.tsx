// src/routes/ProtectedRoute.tsx
// Redirige a /login si el usuario no está autenticado

import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/useAuthStore';

export function ProtectedRoute() {
  const accessToken = useAuthStore((s) => s.accessToken);

  if (!accessToken) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
