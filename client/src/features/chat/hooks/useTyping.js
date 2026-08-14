import { useRef, useCallback } from 'react';
import { useSocket } from '@/hooks/useSocket';
import EVENTS from '@/constants/socketEvents';

export function useTyping(conversationId) {
  const socket = useSocket();
  const timeoutRef = useRef();
  const isTypingRef = useRef(false);

  const emitTyping = useCallback(() => {
    if (!socket || !conversationId) return;

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socket.volatile?.emit ? socket.volatile.emit(EVENTS.TYPING, { conversationId }) : socket.emit(EVENTS.TYPING, { conversationId });
    }

    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      isTypingRef.current = false;
      socket.volatile?.emit ? socket.volatile.emit(EVENTS.STOP_TYPING, { conversationId }) : socket.emit(EVENTS.STOP_TYPING, { conversationId });
    }, 3000);
  }, [conversationId, socket]);

  return emitTyping;
}