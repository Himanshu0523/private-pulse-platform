import { create } from 'zustand';

export const usePresenceStore = create((set, get) => ({
  // Map of userId -> 'online' | 'offline' | 'away' | 'busy'
  presenceMap: {},
  // Map of userId -> { text, emoji, expiresAt }
  customStatusMap: {},

  setUserStatus: (userId, status) => {
    if (!userId) return;
    set((state) => ({
      presenceMap: {
        ...state.presenceMap,
        [String(userId)]: status,
      },
    }));
  },

  setBatchPresence: (statuses = {}) => {
    set((state) => ({
      presenceMap: {
        ...state.presenceMap,
        ...statuses,
      },
    }));
  },

  setCustomStatus: (userId, customStatus) => {
    if (!userId) return;
    set((state) => ({
      customStatusMap: {
        ...state.customStatusMap,
        [String(userId)]: customStatus,
      },
    }));
  },

  getUserStatus: (userId) => {
    return get().presenceMap[String(userId)] || 'offline';
  },

  getUserCustomStatus: (userId) => {
    return get().customStatusMap[String(userId)] || null;
  },
}));
