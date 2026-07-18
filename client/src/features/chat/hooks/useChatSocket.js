import { useEffect } from 'react';
import { useSocket } from '@/hooks/useSocket';
import { useChatStore } from '../store/chatStore';
import EVENTS from '@/constants/socketEvents';

export function useChatSocket() {
  const socket = useSocket();
  const addMessage = useChatStore((s) => s.addMessage);
  const setTyping = useChatStore((s) => s.setTyping);

  useEffect(() => {
    if (!socket) return;

    // New message received
    socket.on(EVENTS.RECEIVE_MESSAGE, (message) => {
      addMessage(message);
    });

    // Message edited
    socket.on(EVENTS.MESSAGE_EDITED, ({ messageId, text, editedAt }) => {
      useChatStore.setState((state) => ({
        messages: state.messages.map((m) =>
          m._id === messageId
            ? { ...m, text, editedAt }
            : m
        ),
      }));
    });

    // Message deleted
    socket.on(EVENTS.MESSAGE_DELETED, ({ messageId }) => {
      useChatStore.setState((state) => ({
        messages: state.messages.map((m) =>
          m._id === messageId ? { ...m, text: 'This message was deleted', isDeleted: true } : m
        ),
      }));
    });

    // Reaction updated
    socket.on(EVENTS.REACTION_UPDATED, ({ messageId, reactions }) => {
      useChatStore.setState((state) => ({
        messages: state.messages.map((m) =>
          m._id === messageId ? { ...m, reactions } : m
        ),
      }));
    });

    // Typing indicators
    socket.on(EVENTS.TYPING, ({ userId, conversationId }) => {
      setTyping(userId, conversationId, true);
      // Auto-clear after 3 seconds
      setTimeout(() => setTyping(userId, conversationId, false), 3000);
    });

    socket.on(EVENTS.STOP_TYPING, ({ userId, conversationId }) => {
      setTyping(userId, conversationId, false);
    });

    return () => {
      socket.off(EVENTS.RECEIVE_MESSAGE);
      socket.off(EVENTS.MESSAGE_EDITED);
      socket.off(EVENTS.MESSAGE_DELETED);
      socket.off(EVENTS.REACTION_UPDATED);
      socket.off(EVENTS.TYPING);
      socket.off(EVENTS.STOP_TYPING);
    };
  }, [addMessage, setTyping, socket]);
}