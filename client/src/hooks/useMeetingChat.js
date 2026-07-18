import { useState, useEffect, useCallback } from 'react';
import { useSocket } from './useSocket';

export default function useMeetingChat(roomCode) {
  const socket = useSocket();
  const [messages, setMessages] = useState([]);
  const [privateMessages, setPrivateMessages] = useState([]);
  const [activePrivateChat, setActivePrivateChat] = useState(null);

  useEffect(() => {
    if (!socket || !roomCode) return;

    const handleNewMessage = (msg) => {
      setMessages((prev) => [...prev, msg]);
    };

    const handlePrivateMessage = (msg) => {
      setPrivateMessages((prev) => [...prev, msg]);
    };

    socket.on('new-message', handleNewMessage);
    socket.on('private-message', handlePrivateMessage);

    return () => {
      socket.off('new-message', handleNewMessage);
      socket.off('private-message', handlePrivateMessage);
    };
  }, [socket, roomCode]);

  const sendMessage = useCallback((text, type = 'text') => {
    if (!socket || !text?.trim()) return;
    socket.emit('send-message', { roomCode, text, type });
  }, [socket, roomCode]);

  const sendPrivateMessage = useCallback((text, toUserId) => {
    if (!socket || !text?.trim()) return;
    socket.emit('private-message', { roomCode, text, toUserId });
  }, [socket, roomCode]);

  const openPrivateChat = useCallback((userId) => {
    setActivePrivateChat(userId);
  }, []);

  const closePrivateChat = useCallback(() => {
    setActivePrivateChat(null);
  }, []);

  return {
    messages,
    sendMessage,
    privateMessages,
    sendPrivateMessage,
    activePrivateChat,
    openPrivateChat,
    closePrivateChat,
  };
}