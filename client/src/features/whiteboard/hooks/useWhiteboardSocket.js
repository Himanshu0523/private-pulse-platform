import { useEffect } from 'react';
import { useSocket } from '@/hooks/useSocket';
import { useWhiteboardStore } from '../store/whiteboardStore';

export function useWhiteboardSocket(roomId) {
  const socket = useSocket();
  const targetRoom = roomId || 'general';
  const addAction = useWhiteboardStore((s) => s.addAction);
  const setHistory = useWhiteboardStore((s) => s.setHistory);
  const clearHistory = useWhiteboardStore((s) => s.clearHistory);
  const updateRemoteCursor = useWhiteboardStore((s) => s.updateRemoteCursor);
  const removeRemoteCursor = useWhiteboardStore((s) => s.removeRemoteCursor);
  const addCollaborator = useWhiteboardStore((s) => s.addCollaborator);
  const removeCollaborator = useWhiteboardStore((s) => s.removeCollaborator);

  useEffect(() => {
    if (!socket) return;

    // Join the whiteboard room
    socket.emit('join-whiteboard', { roomId: targetRoom }, (response) => {
      if (response?.history) {
        setHistory(response.history);
      }
    });

    // Listen for drawings from other peers
    const handleDraw = ({ action }) => {
      if (action) {
        addAction(action);
      }
    };

    // Listen for full state sync (e.g. after undo/redo)
    const handleWhiteboardState = ({ history }) => {
      if (Array.isArray(history)) {
        setHistory(history);
      }
    };

    const handleUndo = () => {
      useWhiteboardStore.getState().undoLocal();
    };

    const handleClear = () => {
      clearHistory();
    };

    const handleCursor = (data) => {
      updateRemoteCursor(data);
    };

    const handleUserJoined = (user) => {
      addCollaborator(user);
    };

    const handleUserLeft = ({ userId }) => {
      removeCollaborator(userId);
      removeRemoteCursor(userId);
    };

    socket.on('draw', handleDraw);
    socket.on('whiteboard-state', handleWhiteboardState);
    socket.on('undo', handleUndo);
    socket.on('clear', handleClear);
    socket.on('whiteboard-cursor', handleCursor);
    socket.on('whiteboard-user-joined', handleUserJoined);
    socket.on('whiteboard-user-left', handleUserLeft);

    return () => {
      socket.emit('leave-whiteboard', { roomId: targetRoom });
      socket.off('draw', handleDraw);
      socket.off('whiteboard-state', handleWhiteboardState);
      socket.off('undo', handleUndo);
      socket.off('clear', handleClear);
      socket.off('whiteboard-cursor', handleCursor);
      socket.off('whiteboard-user-joined', handleUserJoined);
      socket.off('whiteboard-user-left', handleUserLeft);
    };
  }, [
    targetRoom,
    socket,
    addAction,
    setHistory,
    clearHistory,
    updateRemoteCursor,
    removeRemoteCursor,
    addCollaborator,
    removeCollaborator,
  ]);
}