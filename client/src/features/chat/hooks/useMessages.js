import { useState, useEffect, useRef, useCallback } from 'react';
import { getMessages, sendMessage, markAsRead } from '@/features/chat/api/messages';
import { useSocket } from '@/hooks/useSocket';
import EVENTS from '@/constants/socketEvents';

export function useMessages(conversationId) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const socket = useSocket();

  const loadMore = useCallback(async (page = 1) => {
    if (!conversationId) return;
    setLoading(true);
    try {
      const data = await getMessages(conversationId, page);
      const msgs = data.messages || [];
      setMessages(prev => (page === 1 ? msgs : [...msgs, ...prev]));
      if (data.pagination) {
        setPagination(data.pagination);
      }
    } catch (err) {
      console.error('Failed to load messages:', err);
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  // Initial load when conversation changes
  useEffect(() => {
    if (conversationId) {
      loadMore(1);
    }
    return () => setMessages([]);
  }, [conversationId, loadMore]);

  // Real-time socket listeners
  useEffect(() => {
    if (!socket || !conversationId) return;

    // Join the conversation room
    socket.emit(EVENTS.JOIN_CHAT, conversationId);

    // Mark messages as read when focused
    if (document.visibilityState === 'visible') {
      markAsRead(conversationId).catch(() => {});
    }

    const handleNewMessage = (msg) => {
      // Only add messages for the current conversation
      if (msg.conversation === conversationId || msg.conversation?._id === conversationId) {
        setMessages(prev => {
          // Avoid duplicates (message might arrive via both socket room + Redis pub/sub)
          if (prev.some(m => m._id === msg._id)) return prev;
          return [...prev, msg];
        });

        // Auto mark as read if window is focused
        if (document.visibilityState === 'visible') {
          markAsRead(conversationId).catch(() => {});
        }
      }
    };

    const handleMessageDelivered = ({ messageId }) => {
      setMessages(prev =>
        prev.map(m => m._id === messageId ? { ...m, status: 'delivered' } : m)
      );
    };

    const handleMessageSeen = ({ messageId }) => {
      setMessages(prev =>
        prev.map(m => m._id === messageId ? { ...m, status: 'read' } : m)
      );
    };

    socket.on(EVENTS.RECEIVE_MESSAGE, handleNewMessage);
    socket.on(EVENTS.MESSAGE_DELIVERED, handleMessageDelivered);
    socket.on(EVENTS.MESSAGE_SEEN, handleMessageSeen);

    return () => {
      socket.emit(EVENTS.LEAVE_CHAT, conversationId);
      socket.off(EVENTS.RECEIVE_MESSAGE, handleNewMessage);
      socket.off(EVENTS.MESSAGE_DELIVERED, handleMessageDelivered);
      socket.off(EVENTS.MESSAGE_SEEN, handleMessageSeen);
    };
  }, [socket, conversationId]);

  // Send message with optimistic UI
  const send = useCallback(async (formData) => {
    const tempId = Date.now().toString();
    const isFormDataType = formData instanceof FormData;

    // Build optimistic message
    const textContent = isFormDataType ? formData.get('text') : formData.text;
    const tempMsg = {
      _id: tempId,
      text: textContent || '',
      type: 'text',
      sender: { _id: socket?.userId || 'me' },
      status: 'sending',
      createdAt: new Date().toISOString(),
      conversation: conversationId,
    };
    setMessages(prev => [...prev, tempMsg]);

    try {
      // If socket is connected, use socket for speed
      if (socket?.connected && !isFormDataType) {
        socket.emit(EVENTS.SEND_MESSAGE, {
          conversationId,
          text: textContent,
          replyTo: formData.replyTo || null,
        });
        // The server will emit receiveMessage which updates via the listener above
        // Replace optimistic msg when we get the real one
        // For now mark as sent
        setMessages(prev => prev.map(m => m._id === tempId ? { ...m, status: 'sent' } : m));
      } else {
        // Fallback to HTTP (required for file uploads)
        if (isFormDataType) {
          formData.append('conversationId', conversationId);
        }
        const msg = await sendMessage(isFormDataType ? formData : {
          conversationId,
          text: textContent,
        });
        setMessages(prev => prev.map(m => m._id === tempId ? { ...msg, status: 'sent' } : m));
      }
    } catch (err) {
      console.error('Send message failed:', err);
      setMessages(prev => prev.filter(m => m._id !== tempId));
    }
  }, [socket, conversationId]);

  return { messages, loading, send, loadMore, pagination };
}