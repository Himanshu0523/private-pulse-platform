const whiteboardManager = require("../whiteboard/manager");

module.exports = (socket, io) => {
    
    socket.on('join-whiteboard', ({ roomId }, callback) => {
        // ✅ FIX: Leave the previous whiteboard room if they switch boards
        if (socket.whiteboardRoom && socket.whiteboardRoom !== roomId) {
            socket.leave(socket.whiteboardRoom);
        }

        socket.whiteboardRoom = roomId;
        socket.join(roomId);
        
        const history = whiteboardManager.getCurrentState(roomId);
        if (typeof callback === 'function') {
            callback({ history });
        }
    });

    socket.on('draw', ({ roomId, action }) => {
        const index = whiteboardManager.addAction(roomId, action);
        socket.to(roomId).emit('draw', { action, index });
    });

    socket.on('undo', ({ roomId }) => {
        const success = whiteboardManager.undo(roomId);
        if (success) {
            socket.to(roomId).emit('undo');
        }
    });

    socket.on('redo', ({ roomId }) => {
        const success = whiteboardManager.redo(roomId);
        if (success) {
            socket.to(roomId).emit('redo');
        }
    });

    socket.on('clear', ({ roomId }) => {
        whiteboardManager.clear(roomId);
        io.to(roomId).emit('clear');
    });

    socket.on('leave-whiteboard', ({ roomId }) => {
        if (roomId) {
            socket.leave(roomId);
            if (socket.whiteboardRoom === roomId) {
                socket.whiteboardRoom = null;
            }
        }
    });

    socket.on('disconnect', () => {
        // Note: Socket.io automatically forces the socket to leave all rooms on disconnect, 
        // so no explicit socket.leave(roomId) is required here.
        socket.whiteboardRoom = null;
    });
};