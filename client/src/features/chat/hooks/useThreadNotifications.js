import { useEffect } from 'react';
import { useSocket } from '@/hooks/useSocket';

export function useThreadNotifications(onThreadReplyReceived) {
  const socket = useSocket();

  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (notification) => {
      if (notification.type === 'thread_reply' && onThreadReplyReceived) {
        onThreadReplyReceived(notification);
      }
    };

    socket.on('new-notification', handleNewNotification);

    return () => {
      socket.off('new-notification', handleNewNotification);
    };
  }, [socket, onThreadReplyReceived]);
}