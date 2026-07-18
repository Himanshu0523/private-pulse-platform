import { useEffect } from 'react';
import { useSocket } from '@/hooks/useSocket'; 
import { useNotificationStore } from '../store/notificationStore';

export function useNotificationSocket() {
  const incrementUnread = useNotificationStore((s) => s.incrementUnread);  
  const socket = useSocket(); 

  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (notification) => {
      incrementUnread();
    };

    socket.on('new-notification', handleNewNotification);

    return () => {
      socket.off('new-notification', handleNewNotification);
    };
  }, [socket, incrementUnread]);
}