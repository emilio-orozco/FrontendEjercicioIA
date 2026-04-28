// src/stores/useUIStore.ts
// Estado global de UI: filtros del tablero, estado de modales, sidebar

import { create } from 'zustand';
import type { BoardFilters } from '@/types/api';

interface UIState {
  boardFilters: BoardFilters;
  isCreateTicketModalOpen: boolean;
  isSidebarOpen: boolean;
  setBoardFilters: (filters: Partial<BoardFilters>) => void;
  resetBoardFilters: () => void;
  setCreateTicketModalOpen: (open: boolean) => void;
  setSidebarOpen: (open: boolean) => void;
}

const defaultFilters: BoardFilters = {};

export const useUIStore = create<UIState>((set) => ({
  boardFilters: defaultFilters,
  isCreateTicketModalOpen: false,
  isSidebarOpen: true,
  setBoardFilters: (filters) =>
    set((state) => ({ boardFilters: { ...state.boardFilters, ...filters } })),
  resetBoardFilters: () => set({ boardFilters: defaultFilters }),
  setCreateTicketModalOpen: (open) => set({ isCreateTicketModalOpen: open }),
  setSidebarOpen: (open) => set({ isSidebarOpen: open }),
}));
