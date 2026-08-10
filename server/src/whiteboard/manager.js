class WhiteboardManager {
    constructor() {
        this.rooms = new Map(); 
        // roomId -> { history : [] , pointer: -1 }
    }

    // Get or create room state
    getRoomState(roomId) {
        if (!this.rooms.has(roomId)) {
            this.rooms.set(roomId, { history: [], pointer: -1 });
        }
        return this.rooms.get(roomId);
    }

    // Add a new drawing action (push after pointer)
    addAction(roomId, action) {
        const state = this.getRoomState(roomId);

        // Remove any redo history after pointer
        state.history = state.history.slice(0, state.pointer + 1);
        state.history.push(action);
        state.pointer = state.history.length - 1;
        return state.history.length - 1; // new index
    }

    // Undo : decrement pointer
    undo(roomId) {
        const state = this.getRoomState(roomId);
        if (state.pointer >= 0) {
            state.pointer--;
            return true;
        }
        return false;
    }

    // Redo : increment pointer
    redo(roomId) {
        const state = this.getRoomState(roomId);
        if (state.pointer < state.history.length - 1) {
            state.pointer++;
            return true;
        }
        return false;
    }

    // Get current drawing state (history up to pointer)
    getCurrentState(roomId) {
        const state = this.getRoomState(roomId);
        return state.history.slice(0, state.pointer + 1);
    }

    // Clear drawing history
    clear(roomId) {
        const state = this.getRoomState(roomId);
        state.history = [];
        state.pointer = -1;
    }
}

module.exports = new WhiteboardManager();