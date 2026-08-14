import { useState, useEffect, useCallback } from 'react';
import { getMessages, sendMessage, markAsRead, deleteMessage } from '@/features/chat/api/messages';
import { useSocket } from '@/hooks/useSocket';
import { useAuthStore } from '@/store/authStore';
import EVENTS from '@/constants/socketEvents';

export function useMessages(conversationId) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const socket = useSocket();

  // Get current user ID from the auth store (stable selector)
  const currentUserId = useAuthStore((s) => s.user?._id || s.user?.id);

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
    let active = true;
    if (conversationId) {
      Promise.resolve().then(() => {
        if (active) {
          loadMore(1);
        }
      });
    }
    return () => {
      active = false;
      setMessages([]);
    };
  }, [conversationId, loadMore]);

  // Real-time socket listeners
  useEffect(() => {
    if (!socket || !conversationId) return;

    const joinRoom = () => {
      socket.emit(EVENTS.JOIN_CHAT, conversationId);
    };

    // Join the conversation room initially
    joinRoom();

    socket.on('connect', joinRoom);

    // Mark messages as read when focused
    if (document.visibilityState === 'visible') {
      markAsRead(conversationId).catch(() => {});
    }

    const handleNewMessage = (msg) => {
      setMessages((prev) => {
        // 1. Avoid exact real-ID duplicates (server echo to sender)
        if (prev.some((m) => m._id === msg._id)) {
          return prev;
        }

        // 2. Check if this message corresponds to a pending optimistic message
        //    Match by ciphertext for encrypted, by text+sender for plain
        let optIndex = -1;

        if (msg.isEncrypted && msg.ciphertext) {
          optIndex = prev.findIndex(
            (m) => m._id?.toString().startsWith('temp_') && m.isEncrypted && m.ciphertext === msg.ciphertext
          );
        } else if (msg.text) {
          // Match optimistic plain message: same text, same sender, still pending
          optIndex = prev.findIndex(
            (m) =>
              m._id?.toString().startsWith('temp_') &&
              !m.isEncrypted &&
              m.text === msg.text &&
              String(m.sender?._id || m.sender) === String(msg.sender?._id || msg.sender)
          );
        }

        if (optIndex > -1) {
          const updated = [...prev];
          updated[optIndex] = msg;
          return updated;
        }

        return [...prev, msg];
      });
    };

    // When the server confirms our sent message, replace tempId with real _id
    const handleMessageSent = ({ messageId, tempId }) => {
      if (!tempId) return;
      setMessages(prev => {
        const tempExists = prev.some(m => m._id === tempId);
        if (tempExists) {
          // receiveMessage hasn't arrived yet — update the temp message ID now
          return prev.map(m => m._id === tempId ? { ...m, _id: messageId, status: 'sent' } : m);
        }
        // Already replaced by receiveMessage, just ensure status is set
        return prev.map(m => m._id === messageId ? { ...m, status: 'sent' } : m);
      });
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

    const handleMessageDeleted = ({ messageId }) => {
      setMessages(prev =>
        prev.map(m => m._id === messageId ? { ...m, isDeleted: true, text: 'This message was deleted' } : m)
      );
    };

    socket.on(EVENTS.RECEIVE_MESSAGE, handleNewMessage);
    socket.on(EVENTS.MESSAGE_SENT, handleMessageSent);
    socket.on(EVENTS.MESSAGE_DELIVERED, handleMessageDelivered);
    socket.on(EVENTS.MESSAGE_SEEN, handleMessageSeen);
    socket.on(EVENTS.MESSAGE_DELETED, handleMessageDeleted);

    return () => {
      socket.off('connect', joinRoom);
      socket.emit(EVENTS.LEAVE_CHAT, conversationId);
      socket.off(EVENTS.RECEIVE_MESSAGE, handleNewMessage);
      socket.off(EVENTS.MESSAGE_SENT, handleMessageSent);
      socket.off(EVENTS.MESSAGE_DELIVERED, handleMessageDelivered);
      socket.off(EVENTS.MESSAGE_SEEN, handleMessageSeen);
      socket.off(EVENTS.MESSAGE_DELETED, handleMessageDeleted);
    };
  }, [socket, conversationId]);

  // Send message with optimistic UI
  const send = useCallback(async (payload) => {
    const tempId = `temp_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const clientMessageId = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `msg_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const isFormDataType = payload instanceof FormData;

    // Build optimistic message using auth store user ID (not socket.userId which is undefined on client)
    const textContent = isFormDataType ? payload.get('text') : payload.text;
    const tempMsg = {
      _id: tempId,
      clientMessageId,
      text: textContent || '',
      type: 'text',
      sender: { _id: currentUserId || 'me' },
      status: 'sending',
      createdAt: new Date().toISOString(),
      conversation: conversationId,
    };

    if (!isFormDataType && payload.isEncrypted) {
      tempMsg.isEncrypted = true;
      tempMsg.ciphertext = payload.ciphertext;
      tempMsg.encryptedKey = payload.encryptedKey;
      tempMsg.iv = payload.iv;
      tempMsg.keyIv = payload.keyIv;
      tempMsg.senderPublicKeyJwk = payload.senderPublicKeyJwk;
    }

    setMessages(prev => [...prev, tempMsg]);

    try {
      if (socket?.connected && !isFormDataType) {
        // Socket path: send with tempId so server can echo it back
        socket.emit(EVENTS.SEND_MESSAGE, {
          conversationId,
          replyTo: payload.replyTo || null,
          tempId,
          clientMessageId,
          ...payload,
        });
        // Don't update status here — wait for messageSent event from server
      } else {
        // HTTP fallback (required for file uploads)
        if (isFormDataType) {
          payload.append('conversationId', conversationId);
          payload.append('clientMessageId', clientMessageId);
        }
        const msg = await sendMessage(isFormDataType ? payload : {
          conversationId,
          clientMessageId,
          ...payload,
        });
        setMessages(prev => prev.map(m => m._id === tempId ? { ...msg, status: 'sent' } : m));
      }
    } catch (err) {
      console.error('Send message failed:', err);
      setMessages(prev => prev.filter(m => m._id !== tempId));
    }
  }, [socket, conversationId, currentUserId]);

  // Delete message handler
  const deleteMsg = useCallback(async (messageId, mode = 'everyone') => {
    setMessages(prev => prev.map(m => m._id === messageId ? { ...m, isDeleted: true, text: 'This message was deleted' } : m));
    try {
      await deleteMessage({ messageId, mode });
    } catch (err) {
      console.error('Failed to delete message:', err);
    }
  }, []);

  return { messages, loading, send, deleteMsg, loadMore, pagination };
}