import { useState, useEffect, useRef, useCallback } from 'react';
import { useSocket } from '@/hooks/useSocket';
import EVENTS from '@/constants/socketEvents';

export function useTyping(conversationId) {
  const socket = useSocket();
  const timeoutRef = useRef();
  const isTypingRef = useRef(false);
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    if (!socket || !conversationId) return;

    const handleTyping = (data) => {
      if (data?.conversationId === conversationId) {
        setIsTyping(true);
      }
    };

    const handleStopTyping = (data) => {
      if (data?.conversationId === conversationId) {
        setIsTyping(false);
      }
    };

    socket.on(EVENTS.TYPING, handleTyping);
    socket.on(EVENTS.STOP_TYPING, handleStopTyping);

    return () => {
      socket.off(EVENTS.TYPING, handleTyping);
      socket.off(EVENTS.STOP_TYPING, handleStopTyping);
    };
  }, [socket, conversationId]);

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

  return { isTyping, emitTyping };
}