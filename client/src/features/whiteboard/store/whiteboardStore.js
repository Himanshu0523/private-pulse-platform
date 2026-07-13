import { create } from 'zustand'

export const useWhiteboardStore = create((set, get) => ({
  tool: 'pencil',         // pencil | rectangle | circle | eraser
  color: '#ffffff',       // default white for dark background? Better to set dynamically
  brushSize: 2,
  history: [],            // all drawing actions received from server
  currentAction: null,    // current stroke being drawn (locally)

  setTool: (tool) => set({ tool }),
  setColor: (color) => set({ color }),
  setBrushSize: (size) => set({ brushSize: size }),
  
  addAction: (action) =>
    set((state) => ({ history: [...state.history, action] })),
  clearHistory: () => set({ history: [] }),

  // undo/redo could be handled here later
}))