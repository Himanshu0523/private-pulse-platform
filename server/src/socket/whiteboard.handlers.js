const whiteboardManager = require("../whiteboard/manager");

module.exports = (socket, io) => {
    
    socket.on('join-whiteboard', ({ roomId }, callback) => {
        const targetRoom = roomId || 'general';

        if (socket.whiteboardRoom && socket.whiteboardRoom !== targetRoom) {
            socket.leave(socket.whiteboardRoom);
            socket.to(socket.whiteboardRoom).emit('whiteboard-user-left', { 
                userId: socket.userId 
            });
        }

        socket.whiteboardRoom = targetRoom;
        socket.join(targetRoom);
        
        const history = whiteboardManager.getCurrentState(targetRoom);
        if (typeof callback === 'function') {
            callback({ history });
        }

        // Broadcast to other peers that this user joined
        socket.to(targetRoom).emit('whiteboard-user-joined', {
            userId: socket.userId,
            userName: socket.user?.name || 'Collaborator',
            avatar: socket.user?.avatar || null
        });
    });

    socket.on('draw', ({ roomId, action }) => {
        const targetRoom = roomId || 'general';
        const index = whiteboardManager.addAction(targetRoom, action);
        socket.to(targetRoom).emit('draw', { action, index });
    });

    socket.on('cursor-move', ({ roomId, point }) => {
        const targetRoom = roomId || 'general';
        socket.to(targetRoom).emit('whiteboard-cursor', {
            userId: socket.userId,
            userName: socket.user?.name || 'Collaborator',
            avatar: socket.user?.avatar || null,
            point
        });
    });

    socket.on('undo', ({ roomId }, callback) => {
        const targetRoom = roomId || 'general';
        const success = whiteboardManager.undo(targetRoom);
        if (success) {
            const history = whiteboardManager.getCurrentState(targetRoom);
            io.to(targetRoom).emit('whiteboard-state', { history });
            if (typeof callback === 'function') callback({ success: true, history });
        } else {
            if (typeof callback === 'function') callback({ success: false });
        }
    });

    socket.on('redo', ({ roomId }, callback) => {
        const targetRoom = roomId || 'general';
        const success = whiteboardManager.redo(targetRoom);
        if (success) {
            const history = whiteboardManager.getCurrentState(targetRoom);
            io.to(targetRoom).emit('whiteboard-state', { history });
            if (typeof callback === 'function') callback({ success: true, history });
        } else {
            if (typeof callback === 'function') callback({ success: false });
        }
    });

    socket.on('clear', ({ roomId }) => {
        const targetRoom = roomId || 'general';
        whiteboardManager.clear(targetRoom);
        io.to(targetRoom).emit('clear');
    });

    socket.on('leave-whiteboard', ({ roomId }) => {
        const targetRoom = roomId || socket.whiteboardRoom;
        if (targetRoom) {
            socket.leave(targetRoom);
            socket.to(targetRoom).emit('whiteboard-user-left', { userId: socket.userId });
            if (socket.whiteboardRoom === targetRoom) {
                socket.whiteboardRoom = null;
            }
        }
    });

    socket.on('disconnect', () => {
        if (socket.whiteboardRoom) {
            socket.to(socket.whiteboardRoom).emit('whiteboard-user-left', { userId: socket.userId });
            socket.whiteboardRoom = null;
        }
    });
};