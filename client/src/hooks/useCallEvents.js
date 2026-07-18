import { useEffect } from 'react';
import EVENTS from '@/constants/socketEvents';
import { useCallStore } from '@/features/calls/store/callStore';
import toast from 'react-hot-toast';

export const useCallEvents = (socket) => {
  const setIncomingCall = useCallStore((s) => s.setIncomingCall);
  const clearIncomingCall = useCallStore((s) => s.clearIncomingCall);
  const incomingCall = useCallStore((s) => s.incomingCall);

  useEffect(() => {
    if (!socket) return;

    const onIncomingCall = (call) => {
      setIncomingCall(call);
    };

    const onMissedCall = ({ callId }) => {
      // Clear if it's the current incoming call
      useCallStore.getState().clearIncomingCall();
      toast.error('Missed call');
    };

    const onAccepted = () => {
      clearIncomingCall();
    };

    socket.on(EVENTS.CALL_INCOMING, onIncomingCall);
    socket.on(EVENTS.CALL_MISSED, onMissedCall);
    socket.on(EVENTS.CALL_ACCEPTED, onAccepted);

    return () => {
      socket.off(EVENTS.CALL_INCOMING, onIncomingCall);
      socket.off(EVENTS.CALL_MISSED, onMissedCall);
      socket.off(EVENTS.CALL_ACCEPTED, onAccepted);
    };
  }, [socket, setIncomingCall, clearIncomingCall]);
};