import { useRef, useCallback } from 'react';
import { useSocket } from '@/hooks/useSocket';
import EVENTS from '@/constants/socketEvents';

export function useTyping(conversationId) {
  const socket = useSocket();
  const timeoutRef = useRef();

  const emitTyping = useCallback(() => {
    if (!socket || !conversationId) return;
    socket.emit(EVENTS.TYPING, { conversationId });
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      socket.emit(EVENTS.STOP_TYPING, { conversationId });
    }, 2000);
  }, [conversationId, socket]);

  return emitTyping;
}