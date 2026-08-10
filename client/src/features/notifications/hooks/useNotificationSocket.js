import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSocket } from '@/hooks/useSocket'; 
import { useNotificationStore } from '../store/notificationStore';

export function useNotificationSocket() {
  const incrementUnread = useNotificationStore((s) => s.incrementUnread);  
  const socket = useSocket(); 
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (notification) => {
      incrementUnread();
      // Invalidate ALL notification-related query keys so every page stays in sync
      queryClient.invalidateQueries({ queryKey: ['notification_hub_data'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unreadCount'] });
    };

    socket.on('new-notification', handleNewNotification);

    return () => {
      socket.off('new-notification', handleNewNotification);
    };
  }, [socket, incrementUnread, queryClient]);
}