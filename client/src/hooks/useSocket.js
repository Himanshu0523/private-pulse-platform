import { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { getToken } from '@/utils/token'; 


// Connect to the same origin (Vite will proxy to the backend)
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

let globalSocket = null; 

export function useSocket() {
  const [socket, setSocket] = useState(globalSocket);
  const [connected, setConnected] = useState(false);
  const token = getToken(); 

  useEffect(() => {

    if (globalSocket) {
      setSocket(globalSocket);
      setConnected(globalSocket.connected);
      return;
    }

    // If no token, don't connect (user is not logged in)
    if (!token) return;

    const newSocket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    newSocket.on('connect', () => {
      console.log('Socket connected');
      setConnected(true);
      setSocket(newSocket);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      setConnected(false);
    });

    newSocket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
      // Optionally clear token if auth error
      if (err.message === 'Invalid token') {
        localStorage.removeItem('accessToken');
        window.location.href = '/login';
      }
    });

    globalSocket = newSocket;
    setSocket(newSocket);
    setConnected(newSocket.connected);

    // Cleanup on unmount (but keep global socket alive for other components)
    return () => {
      // Don't disconnect the global socket here, only remove listeners from this instance
      newSocket.off('connect');
      newSocket.off('disconnect');
      newSocket.off('connect_error');
    };
  }, [token]);

  // Expose socket and connection status
  return socket;
}