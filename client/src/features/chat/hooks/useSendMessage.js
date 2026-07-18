import { useCallback } from 'react';
import { useSocket } from '@/hooks/useSocket';
import { sendMessageHTTP } from '@/features/chat/api/messages';
import EVENTS from '@/constants/socketEvents';

export function useSendMessage(conversationId) {
  const socket = useSocket();

  const sendMessage = useCallback(async (content, replyTo = null) => {
    if (!conversationId || !content?.trim()) return;

    if (socket?.connected) {
      socket.emit(EVENTS.SEND_MESSAGE, {
        conversationId,
        text: content.trim(),
        replyTo,
      });
    } else {
      // Fallback to HTTP when socket is disconnected
      try {
        await sendMessageHTTP({
          conversationId,
          text: content.trim(),
          replyTo,
        });
      } catch (err) {
        console.error('Failed to send message via HTTP:', err);
      }
    }
  }, [conversationId, socket]);

  return sendMessage;
}