import { useState, useEffect, useCallback } from 'react';
import { getConversations } from '../api/conversations';
import { useSocket } from '@/hooks/useSocket';
import EVENTS from '@/constants/socketEvents';

/**
 * Local-state based conversations hook (used by chat feature components).
 * For the React Query-based version, use `@/hooks/useConversations` instead.
 */
export function useConversations() {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const socket = useSocket();

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getConversations();
      setConversations(data);
    } catch (err) {
      console.error('Failed to load conversations:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setLoading(true);
      getConversations()
        .then((data) => {
          if (active) setConversations(data);
        })
        .catch((err) => {
          console.error('Failed to load conversations:', err);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!socket) return;
    socket.on(EVENTS.CONVERSATION_UPDATED, refresh);
    socket.on(EVENTS.NEW_CONVERSATION, refresh);
    return () => {
      socket.off(EVENTS.CONVERSATION_UPDATED, refresh);
      socket.off(EVENTS.NEW_CONVERSATION, refresh);
    };
  }, [socket, refresh]);

  return { conversations, loading, refresh };
}