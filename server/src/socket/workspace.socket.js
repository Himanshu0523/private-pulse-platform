const WorkspaceMember = require('../models/WorkspaceMember');

/**
 * Handles workspace room joining and membership validation.
 * Called once per socket connection.
 *
 * The client emits 'workspace:join' with the current workspaceId after auth.
 * The server validates membership and joins the workspace room for broadcasting.
 */
module.exports = (socket, io) => {
  socket.on('workspace:join', async (workspaceId) => {
    try {
      if (!workspaceId) {
        socket.emit('workspace:error', { message: 'workspaceId is required' });
        return;
      }

      const membership = await WorkspaceMember.findOne({
        workspace: workspaceId,
        user: socket.userId,
      });

      if (!membership) {
        socket.emit('workspace:error', { message: 'You are not a member of this workspace' });
        return;
      }

      // Store on socket for later use
      socket.workspaceId = workspaceId;
      socket.workspaceRole = membership.role;

      // Join the workspace broadcast room
      socket.join(`workspace:${workspaceId}`);

      // Confirm to the client
      socket.emit('workspace:joined', { workspaceId, role: membership.role });

      console.log(`Workspace: ${socket.userId} joined workspace ${workspaceId}`);
    } catch (err) {
      console.error('workspace:join error:', err);
      socket.emit('workspace:error', { message: 'Internal server error' });
    }
  });

  socket.on('workspace:leave', () => {
    if (socket.workspaceId) {
      socket.leave(`workspace:${socket.workspaceId}`);
      socket.workspaceId = null;
      socket.workspaceRole = null;
      socket.emit('workspace:left');
    }
  });

  // When socket disconnects, workspace context is cleared automatically
  socket.on('disconnect', () => {
    // No explicit leave needed; socket rooms are torn down.
    // But we can still nullify the props if needed.
    socket.workspaceId = null;
    socket.workspaceRole = null;
  });
};