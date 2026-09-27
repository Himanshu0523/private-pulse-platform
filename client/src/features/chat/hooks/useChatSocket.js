import { useEffect } from 'react';
import { useSocket } from '@/hooks/useSocket';
import { useChatStore } from '../store/chatStore';
import { useToast } from '@/context/ToastContext';
import EVENTS from '@/constants/socketEvents';

export function useChatSocket() {
  const socket = useSocket();
  const addMessage = useChatStore((s) => s.addMessage);
  const setTyping = useChatStore((s) => s.setTyping);
  const toastContext = useToast();
  const showToast = toastContext?.showToast;

  useEffect(() => {
    if (!socket) return;

    const handleReceiveMessage = (message) => {
      addMessage(message);
    };

    const handleChatError = (err) => {
      const msg = err?.message || (typeof err === 'string' ? err : 'A chat error occurred');
      if (showToast) {
        showToast(msg, 'error');
      }
    };

    const handleMessageEdited = ({ messageId, text, editedAt }) => {
      useChatStore.setState((state) => ({
        messages: state.messages.map((m) =>
          m._id === messageId
            ? { ...m, text, editedAt }
            : m
        ),
      }));
    };

    const handleMessageDeleted = ({ messageId }) => {
      useChatStore.setState((state) => ({
        messages: state.messages.map((m) =>
          m._id === messageId ? { ...m, text: 'This message was deleted', isDeleted: true } : m
        ),
      }));
    };

    const handleReactionUpdated = ({ messageId, reactions }) => {
      useChatStore.setState((state) => ({
        messages: state.messages.map((m) =>
          m._id === messageId ? { ...m, reactions } : m
        ),
      }));
    };

    const handleTyping = ({ userId, conversationId }) => {
      setTyping(userId, conversationId, true);
      // Auto-clear after 3 seconds
      setTimeout(() => setTyping(userId, conversationId, false), 3000);
    };

    const handleStopTyping = ({ userId, conversationId }) => {
      setTyping(userId, conversationId, false);
    };

    socket.on(EVENTS.RECEIVE_MESSAGE, handleReceiveMessage);
    socket.on(EVENTS.CHAT_ERROR, handleChatError);
    socket.on(EVENTS.MESSAGE_EDITED, handleMessageEdited);
    socket.on(EVENTS.MESSAGE_DELETED, handleMessageDeleted);
    socket.on(EVENTS.REACTION_UPDATED, handleReactionUpdated);
    socket.on(EVENTS.TYPING, handleTyping);
    socket.on(EVENTS.STOP_TYPING, handleStopTyping);

    return () => {
      socket.off(EVENTS.RECEIVE_MESSAGE, handleReceiveMessage);
      socket.off(EVENTS.CHAT_ERROR, handleChatError);
      socket.off(EVENTS.MESSAGE_EDITED, handleMessageEdited);
      socket.off(EVENTS.MESSAGE_DELETED, handleMessageDeleted);
      socket.off(EVENTS.REACTION_UPDATED, handleReactionUpdated);
      socket.off(EVENTS.TYPING, handleTyping);
      socket.off(EVENTS.STOP_TYPING, handleStopTyping);
    };
  }, [addMessage, setTyping, socket, showToast]);
}