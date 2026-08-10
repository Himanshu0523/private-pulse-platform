import { useEffect } from 'react';
import { useSocket } from '@/hooks/useSocket';
import { useScheduledStore } from '@/store/scheduledStore';
import { useAuthStore } from '@/store/authStore';

export function useScheduledSocket() {
  const socket = useSocket();
  const addMessage = useScheduledStore((s) => s.addMessage);
  const removeMessage = useScheduledStore((s) => s.removeMessage);
  const updateMessage = useScheduledStore((s) => s.updateMessage);
  const user = useAuthStore((s) => s.user);
  const currentUserId = user?._id || user?.id;

  useEffect(() => {
    if (!socket) return;

    // When a scheduled message is created (by me on another device, optional)
    const handleNew = (msg) => {
      if (msg.sender === currentUserId || msg.sender?._id === currentUserId) {
        addMessage(msg);
      }
    };

    // When a scheduled message is successfully sent
    const handleSent = ({ scheduledId, liveMessage }) => {
      removeMessage(scheduledId);
    };

    // When a scheduled message fails
    const handleFailed = ({ scheduledId, error }) => {
      updateMessage(scheduledId, { status: 'FAILED', failureReason: error });
    };

    socket.on('scheduled-message:new', handleNew);
    socket.on('scheduled-message:sent', handleSent);
    socket.on('scheduled-message:failed', handleFailed);

    return () => {
      socket.off('scheduled-message:new', handleNew);
      socket.off('scheduled-message:sent', handleSent);
      socket.off('scheduled-message:failed', handleFailed);
    };
  }, [socket, currentUserId, addMessage, removeMessage, updateMessage]);
}