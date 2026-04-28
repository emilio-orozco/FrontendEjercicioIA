// src/hooks/usePermissions.ts
// Hook que deriva las funciones de permisos del usuario autenticado

import { useAuthStore } from '@/features/auth/useAuthStore';
import {
  canEditTicket,
  canArchiveTicket,
  canChangeTicketStatus,
  canDeleteComment,
  canViewArchivedTickets,
} from '@/utils/permissions';
import type { Ticket, Comment } from '@/types/api';

export function usePermissions() {
  const currentUser = useAuthStore((s) => s.currentUser);

  return {
    canEditTicket: (ticket: Ticket) =>
      currentUser ? canEditTicket(currentUser, ticket) : false,
    canArchiveTicket: (ticket: Ticket) =>
      currentUser ? canArchiveTicket(currentUser, ticket) : false,
    canChangeTicketStatus: (ticket: Ticket) =>
      currentUser ? canChangeTicketStatus(currentUser, ticket) : false,
    canDeleteComment: (comment: Comment) =>
      currentUser ? canDeleteComment(currentUser, comment) : false,
    canViewArchivedTickets: () =>
      currentUser ? canViewArchivedTickets(currentUser) : false,
  };
}
