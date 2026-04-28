// src/utils/permissions.ts
// Funciones puras de permisos basadas en specs.md §2.1

import type { User, Ticket, Comment } from '@/types/api';

export function canEditTicket(user: User, ticket: Ticket): boolean {
  return user.role === 'admin' || ticket.created_by === user.id;
}

export function canArchiveTicket(user: User, ticket: Ticket): boolean {
  return user.role === 'admin' || ticket.created_by === user.id;
}

export function canChangeTicketStatus(user: User, ticket: Ticket): boolean {
  return user.role === 'admin' || ticket.created_by === user.id;
}

export function canDeleteComment(user: User, comment: Comment): boolean {
  return user.role === 'admin' || comment.author_id === user.id;
}

export function canViewArchivedTickets(user: User): boolean {
  return user.role === 'admin';
}
