import { create } from 'zustand';

interface AppState {
  orgId: string | null;
  orgName: string | null;
  userRole: string | null;
  sidebarOpen: boolean;
  setOrg: (id: string, name: string) => void;
  setUserRole: (role: string) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  orgId: null,
  orgName: null,
  userRole: null,
  sidebarOpen: true,
  setOrg: (id, name) => set({ orgId: id, orgName: name }),
  setUserRole: (role) => set({ userRole: role }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
}));
