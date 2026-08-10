import { create } from 'zustand';

export const useScheduledStore = create((set, get) => ({
  messages: [],               // all scheduled messages for current user
  setMessages: (messages) => set({ messages }),
  
  addMessage: (msg) => set((state) => ({
    messages: [...state.messages, msg],
  })),

  removeMessage: (id) => set((state) => ({
    messages: state.messages.filter((m) => m._id !== id),
  })),

  updateMessage: (id, updates) => set((state) => ({
    messages: state.messages.map((m) =>
      m._id === id ? { ...m, ...updates } : m
    ),
  })),

  getPendingCount: () => {
    return get().messages.filter((m) => m.status === 'PENDING').length;
  },
}));