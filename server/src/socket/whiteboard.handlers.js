const whiteboardManager = require("../whiteboard/manager");

module.exports = (socket, io) => {
    // When a user joins a whiteboard room
    socket.on('join-whiteboard', ({ roomId }, callback) => {
        // Store roomId on socket for cleanup
        socket.whiteboardRoom = roomId;
        // Join the socket.io room
        socket.join(roomId);
        // Send the current drawing state to the joining user
        const history = whiteboardManager.getCurrentState(roomId);
        if (typeof callback === 'function') {
            callback({ history });
        }
    });

    // Draw event
    socket.on('draw', ({ roomId, action }) => {
        // Add action to state history and get its index
        const index = whiteboardManager.addAction(roomId, action);
        // Broadcast to all participants in the room except sender
        socket.to(roomId).emit('draw', { action, index });
    });

    // Undo event
    socket.on('undo', ({ roomId }) => {
        const success = whiteboardManager.undo(roomId);
        if (success) {
            socket.to(roomId).emit('undo');
        }
    });

    // Redo event
    socket.on('redo', ({ roomId }) => {
        const success = whiteboardManager.redo(roomId);
        if (success) {
            socket.to(roomId).emit('redo');
        }
    });

    // Clear event
    socket.on('clear', ({ roomId }) => {
        whiteboardManager.clear(roomId);
        io.to(roomId).emit('clear');
    });

    // On disconnect or leave
    socket.on('leave-whiteboard', ({ roomId }) => {
        if (roomId) {
            socket.leave(roomId);
        }
    });

    socket.on('disconnect', () => {
        const roomId = socket.whiteboardRoom;
        if (roomId) {
            socket.leave(roomId);
        }
    });
};