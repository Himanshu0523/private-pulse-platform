import React, { useEffect, useState, useMemo } from 'react';
import { io } from 'socket.io-client';
import { SocketContext } from './SocketContext';
import { useAuthStore } from '@/store/authStore';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const accessToken = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    if (!accessToken) {
      setSocket(null);
      return;
    }

    const newSocket = io(SOCKET_URL, {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    newSocket.on('connect', () => {
      console.log('Global Socket connected');
      setSocket(newSocket);
    });

    newSocket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
      if (err.message === 'Invalid token') {
        localStorage.removeItem('accessToken');
        window.location.href = '/login';
      }
    });

    // Cleanup
    return () => {
        if (newSocket.connected){
            newSocket.disconnect();
        } else {
            newSocket.close();
        }
      setSocket(null);
    };
  }, [accessToken]); 

  // ✅ IMPROVEMENT: Memoize context value to prevent unnecessary re-renders of consumers
  const contextValue = useMemo(() => socket, [socket]);

  return (
    <SocketContext.Provider value={contextValue}>
      {children}
    </SocketContext.Provider>
  );
};