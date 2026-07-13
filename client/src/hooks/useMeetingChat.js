import { useState, useEffect } from 'react';
import { useSocket } from './useSocket';

export default function useMeetingChat(roomCode) {
  const socket = useSocket();
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    if (!socket || !roomCode) return;

    const handleNewMessage = (msg) => {
      setMessages((prev) => [...prev, msg]);
    };

    socket.on('new-message', handleNewMessage);
    return () => socket.off('new-message', handleNewMessage);
  }, [socket, roomCode]);

  const sendMessage = (text, type = 'text') => {
    if (!socket || !text.trim()) return;
    socket.emit('send-message', { roomCode, text, type });
  };

  return { messages, sendMessage };
}