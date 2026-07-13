import { create } from 'zustand'

export const useSocketStore = create((set) => ({
  connected: false,
  setConnected: (val) => set({ connected: val }),
}))