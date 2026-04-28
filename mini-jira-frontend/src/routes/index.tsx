// src/routes/index.tsx

import { createBrowserRouter } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { LoginPage } from '@/features/auth/LoginPage';
import { AuthCallbackPage } from '@/features/auth/AuthCallbackPage';
import { BoardPage } from '@/features/board/BoardPage';
import { TicketDetailPage } from '@/features/tickets/TicketDetailPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/auth/callback', element: <AuthCallbackPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      { path: '/', element: <BoardPage /> },
      { path: '/board', element: <BoardPage /> },
      { path: '/tickets/:id', element: <TicketDetailPage /> },
      { path: '/dashboard', element: <DashboardPage /> },
    ],
  },
  // Catch-all: redirige a /board (ProtectedRoute maneja la auth)
  { path: '*', element: <BoardPage /> },
]);
