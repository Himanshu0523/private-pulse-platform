import { create } from 'zustand';
import apiClient from '@/services/axios';

export const useWorkspaceStore = create((set, get) => ({
  currentWorkspace: null,
  workspaces: [],
  members: [],
  isLoading: false,
  error: null,

  setCurrentWorkspace: (workspace) => set({ currentWorkspace: workspace }),

  fetchWorkspaces: async () => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await apiClient.get('/workspaces');
      const workspaces = data.workspaces || [];
      const current = get().currentWorkspace || workspaces[0] || null;
      set({ workspaces, currentWorkspace: current, isLoading: false });
      if (current) {
        get().fetchMembers(current._id);
      }
      return workspaces;
    } catch (err) {
      set({ error: err.response?.data?.message || 'Failed to load workspaces', isLoading: false });
      return [];
    }
  },

  fetchMembers: async (workspaceId) => {
    if (!workspaceId) return [];
    try {
      const { data } = await apiClient.get(`/workspaces/${workspaceId}/members`);
      const members = data.members || [];
      set({ members });
      return members;
    } catch (err) {
      console.error('Failed to fetch workspace members:', err);
      return [];
    }
  },

  createWorkspace: async (payload) => {
    const { data } = await apiClient.post('/workspaces', payload);
    const newWs = data.workspace;
    set((state) => ({
      workspaces: [...state.workspaces, newWs],
      currentWorkspace: newWs,
    }));
    return newWs;
  },

  updateWorkspace: async (workspaceId, updates) => {
    const { data } = await apiClient.put(`/workspaces/${workspaceId}`, updates);
    const updated = data.workspace;
    set((state) => ({
      workspaces: state.workspaces.map((w) => (w._id === workspaceId ? updated : w)),
      currentWorkspace: state.currentWorkspace?._id === workspaceId ? updated : state.currentWorkspace,
    }));
    return updated;
  },
}));
