import { useContext } from 'react';
import { SocketContext } from '@/context/SocketContext';

export function useSocket() {
  const socket = useContext(SocketContext);
  
  if (socket === undefined) {
    console.warn('useSocket must be used within a SocketProvider');
  }
  
  return socket;
}