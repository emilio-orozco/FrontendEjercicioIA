// src/types/api.ts

import type { UserRole, TicketStatus, TicketPriority } from './enums';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Ticket {
  id: string;
  title: string;
  description: string | null;
  status: TicketStatus;
  priority: TicketPriority;
  is_blocked: boolean;
  version: number;
  created_by: string;
  created_by_user: User;
  assignees: User[];
  labels: string[];
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Comment {
  id: string;
  ticket_id: string;
  author_id: string;
  author: User;
  body: string;
  archived_at: string | null;
  created_at: string;
}

// --- Métricas ---

export interface TicketsByStatus {
  status: TicketStatus;
  count: number;
}

export interface TicketsByMember {
  user_id: string;
  name: string;
  count: number;
}

export interface TicketsClosedByMonth {
  month: string; // "YYYY-MM"
  count: number;
}

export interface MetricsSummary {
  tickets_by_status: TicketsByStatus[];
  tickets_by_member: TicketsByMember[];
  tickets_closed_by_month: TicketsClosedByMonth[];
}

// --- Filtros ---

export interface BoardFilters {
  status?: TicketStatus[];
  priority?: TicketPriority;
  assignee_id?: string;
  label?: string;
  created_from?: string;
  created_to?: string;
}

export interface DashboardFilters {
  from?: string;
  to?: string;
  status?: TicketStatus[];
  assignee_id?: string;
}

// --- Payloads de escritura ---

export interface CreateTicketPayload {
  title: string;
  description?: string;
  priority: TicketPriority;
  assignee_ids?: string[];
  labels?: string[];
}

export interface UpdateTicketPayload {
  title?: string;
  description?: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  is_blocked?: boolean;
  assignee_ids?: string[];
  labels?: string[];
  version: number; // OBLIGATORIO para Optimistic Locking
}

export interface CreateCommentPayload {
  body: string;
}
