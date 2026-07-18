import { useEffect } from 'react';
import { useSocket } from '../../../hooks/useSocket';
import { useCallStore } from '../store/callStore';
import { useToast } from '@/context/ToastContext';

export const useCallListener = () => {
  const socket = useSocket();
  const { showToast } = useToast();

  useEffect(() => {
    if (!socket) return;

    const handleIncoming = (data) => {
      console.log('📞 Incoming call:', data);
      useCallStore.getState().setIncomingCall({
        callId: data.callId,
        fromUserId: data.from,
        conversationId: data.conversationId,
        type: data.type,
        isIncoming: true,
      });
      showToast(`Incoming ${data.type} call...`, 'info');
    };

    const handleAccepted = (data) => {
      console.log('Call accepted by:', data.answeredBy);
      // Optionally update UI
    };

    const handleEnded = (data) => {
      console.log('Call ended');
      useCallStore.getState().clearActiveCall();
      useCallStore.getState().clearIncomingCall();
      showToast('Call ended', 'info');
    };

    socket.on('call:incoming', handleIncoming);
    socket.on('call:accepted', handleAccepted);
    socket.on('call:ended', handleEnded);

    return () => {
      socket.off('call:incoming', handleIncoming);
      socket.off('call:accepted', handleAccepted);
      socket.off('call:ended', handleEnded);
    };
  }, [socket, showToast]);
};