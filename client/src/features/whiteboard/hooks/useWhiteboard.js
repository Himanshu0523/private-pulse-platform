import { useCallback } from 'react';
import { useSocket } from '@/hooks/useSocket';

export function useWhiteboard(roomId) {
  const socket = useSocket();
  const targetRoom = roomId || 'general';

  const sendDraw = useCallback(
    (action) => {
      socket?.emit('draw', { roomId: targetRoom, action });
    },
    [targetRoom, socket]
  );

  const sendUndo = useCallback(() => {
    socket?.emit('undo', { roomId: targetRoom });
  }, [targetRoom, socket]);

  const sendRedo = useCallback(() => {
    socket?.emit('redo', { roomId: targetRoom });
  }, [targetRoom, socket]);

  const sendClear = useCallback(() => {
    socket?.emit('clear', { roomId: targetRoom });
  }, [targetRoom, socket]);

  const sendCursor = useCallback(
    (point) => {
      socket?.emit('cursor-move', { roomId: targetRoom, point });
    },
    [targetRoom, socket]
  );

  return { sendDraw, sendUndo, sendRedo, sendClear, sendCursor };
}