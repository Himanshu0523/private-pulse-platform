import { create } from 'zustand';

export const useWhiteboardStore = create((set) => ({
  tool: 'pencil',         // 'pencil' | 'line' | 'arrow' | 'rectangle' | 'circle' | 'text' | 'eraser'
  color: '#818cf8',       // default indigo-400 for high visibility on dark theme
  brushSize: 3,
  fillColor: 'transparent',
  history: [],            // all drawing actions received from server + local
  currentAction: null,    // current stroke / shape being drawn locally
  remoteCursors: {},      // { [userId]: { userName, avatar, x, y, color, lastUpdated } }
  collaborators: new Map(), // Map<userId, user>

  setTool: (tool) => set({ tool }),
  setColor: (color) => set({ color }),
  setBrushSize: (size) => set({ brushSize: size }),
  setFillColor: (fillColor) => set({ fillColor }),

  addAction: (action) =>
    set((state) => ({
      history: [...state.history, action],
    })),

  setHistory: (history) => set({ history: Array.isArray(history) ? history : [] }),

  clearHistory: () => set({ history: [], currentAction: null }),

  undoLocal: () =>
    set((state) => ({
      history: state.history.slice(0, -1),
    })),

  updateRemoteCursor: ({ userId, userName, avatar, point }) =>
    set((state) => {
      if (!userId || !point) return state;
      // Stable color per userId
      const colors = ['#f43f5e', '#ec4899', '#d946ef', '#a855f7', '#8b5cf6', '#6366f1', '#3b82f6', '#0ea5e9', '#06b6d4', '#14b8a6', '#10b981', '#84cc16', '#eab308', '#f97316'];
      const colorIndex = Math.abs(
        userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
      ) % colors.length;

      return {
        remoteCursors: {
          ...state.remoteCursors,
          [userId]: {
            userName: userName || 'Collaborator',
            avatar,
            x: point.x,
            y: point.y,
            color: colors[colorIndex],
            lastUpdated: Date.now(),
          },
        },
      };
    }),

  removeRemoteCursor: (userId) =>
    set((state) => {
      const nextCursors = { ...state.remoteCursors };
      delete nextCursors[userId];
      return { remoteCursors: nextCursors };
    }),

  addCollaborator: (user) =>
    set((state) => {
      if (!user?.userId) return state;
      const nextMap = new Map(state.collaborators);
      nextMap.set(user.userId, user);
      return { collaborators: nextMap };
    }),

  removeCollaborator: (userId) =>
    set((state) => {
      if (!userId) return state;
      const nextMap = new Map(state.collaborators);
      nextMap.delete(userId);
      const nextCursors = { ...state.remoteCursors };
      delete nextCursors[userId];
      return { collaborators: nextMap, remoteCursors: nextCursors };
    }),
}));