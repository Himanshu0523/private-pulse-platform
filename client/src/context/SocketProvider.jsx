import { useEffect, useState, useMemo } from 'react';
import { io } from 'socket.io-client';
import { SocketContext } from './SocketContext';
import { useAuthStore } from '@/store/authStore';
import { useSocketStore } from '@/store/socketStore';
import { queryClient } from '@/app/queryClient';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const accessToken = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    let active = true;

    if (!accessToken) {
      Promise.resolve().then(() => {
        if (active) setSocket(null);
      });
      useSocketStore.getState().setConnectionState({
        connected: false,
        isReconnecting: false,
        isRecovered: null,
        syncStatus: 'synced',
      });
      return () => { active = false; };
    }

    const newSocket = io(SOCKET_URL, {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    newSocket.on('connect', () => {
      console.log('Global Socket connected. Recovered:', newSocket.recovered);
      if (active) setSocket(newSocket);

      const isRecovered = Boolean(newSocket.recovered);
      useSocketStore.getState().setConnectionState({
        connected: true,
        isReconnecting: false,
        isRecovered,
        syncStatus: isRecovered ? 'synced' : 'resyncing',
        lastConnectedAt: Date.now(),
      });

      // If state was NOT recovered automatically (e.g. server restarted or window expired),
      // perform client-side resync by invalidating queries
      if (!isRecovered) {
        if (queryClient) {
          queryClient.invalidateQueries();
        }
        setTimeout(() => {
          useSocketStore.getState().setConnectionState({ syncStatus: 'synced' });
        }, 1500);
      }
    });

    newSocket.on('disconnect', (reason) => {
      console.warn('Global Socket disconnected:', reason);
      useSocketStore.getState().setConnectionState({
        connected: false,
        isReconnecting: true,
        isRecovered: false,
        syncStatus: 'reconnecting',
        disconnectionTime: Date.now(),
      });
    });

    newSocket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
      if (err.message === 'Invalid token' || err.message === 'Authentication failed') {
        localStorage.removeItem('accessToken');
        window.location.href = '/login';
      }
    });

    if (newSocket.io) {
      newSocket.io.on('reconnect_attempt', (attempt) => {
        console.log(`Socket reconnect attempt #${attempt}`);
        useSocketStore.getState().setConnectionState({
          connected: false,
          isReconnecting: true,
          syncStatus: 'reconnecting',
        });
      });
    }

    // Cleanup
    return () => {
      active = false;
      if (newSocket.connected) {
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