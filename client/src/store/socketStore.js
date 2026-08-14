import { create } from 'zustand';

export const useSocketStore = create((set) => ({
  connected: false,
  isReconnecting: false,
  isRecovered: null,
  syncStatus: 'synced', // 'synced' | 'reconnecting' | 'resyncing' | 'error'
  lastConnectedAt: null,
  disconnectionTime: null,

  setConnected: (val) => set({ connected: val }),
  setConnectionState: (state) => set((prev) => ({ ...prev, ...state })),
}));