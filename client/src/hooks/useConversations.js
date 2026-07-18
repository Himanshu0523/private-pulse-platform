import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getConversations } from '@/features/chat/api/conversations';
import { useSocket } from '@/hooks/useSocket';
import { useEffect } from 'react';
import EVENTS from '@/constants/socketEvents'; 
export function useConversations() {
  const socket = useSocket();
  const queryClient = useQueryClient(); 

  const query = useQuery({
    queryKey: ['conversations'],
    queryFn: async () => {
      try {
        const data = await getConversations();
        return data || [];
      } catch (error) {
        console.warn('Failed to load conversations:', error);
        return [];
      }
    },
    refetchOnWindowFocus: false,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!socket) return;
    const handler = () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    };

    socket.on(EVENTS.CONVERSATION_UPDATED, handler); 
    socket.on(EVENTS.NEW_CONVERSATION, handler);

    return () => {
      socket.off(EVENTS.CONVERSATION_UPDATED, handler);
      socket.off(EVENTS.NEW_CONVERSATION, handler);
    };
  }, [socket, queryClient]); // ✅ FIX: queryClient is stable, unlike 'query'

  return query;
}