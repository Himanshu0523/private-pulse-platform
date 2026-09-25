import { create } from 'zustand'

export const useUIStore = create((set) => ({
    sidebarOpen: false,
    toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
    setSidebarOpen: (open) => set({ sidebarOpen: open }),
    sidebarWidth: 75,
    setSidebarWidth: (w) => set({ sidebarWidth: w }),
}))