import { useSocket } from '@/hooks/useSocket'
import { useCallStore } from '../store/callStore'
import { useNavigate } from 'react-router-dom'
import { useToast } from '@/context/ToastContext'
import EVENTS from '@/constants/socketEvents'

export function useCall() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const socket = useSocket()

  const startCall = ({ conversationId, type, targetUserId, targetUser }) => {
    console.log("Attempting to start call...");
    const timeout = setTimeout(() => {
      console.error("Call creation timed out");
      showToast("Server timed out. Please try again.", "error");
    }, 10000); // 10s timeout

    socket?.once(EVENTS.CALL_CREATED, ({ callId }) => {
      clearTimeout(timeout);
      console.log("Call created!", callId);
      useCallStore.getState().setActiveCall({
        callId,
        conversationId,
        type,
        isInitiator: true,
        targetUser
      })
    })
    socket?.emit(EVENTS.CALL_START, { conversationId, type, targetUserId })
  }

  const acceptCall = (callId) => {
    socket?.emit(EVENTS.CALL_ACCEPT, { callId })
    const { incomingCall } = useCallStore.getState()
    if (incomingCall) {
      useCallStore.getState().setActiveCall({
        callId,
        conversationId: incomingCall.conversationId,
        type: incomingCall.type,
        isInitiator: false,
        targetUser: incomingCall.from
      })
      useCallStore.getState().clearIncomingCall()
      navigate(`/calls/${callId}`)
    }
  }

  const rejectCall = (callId) => {
    socket?.emit(EVENTS.CALL_REJECT, { callId })
    useCallStore.getState().clearIncomingCall()
  }

  const endCall = (callId) => {
    socket?.emit(EVENTS.CALL_END, { callId })
    useCallStore.getState().clearActiveCall()
    navigate('/dashboard')
  }

  return { startCall, acceptCall, rejectCall, endCall }
}