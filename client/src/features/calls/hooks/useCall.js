import { useSocket } from '@/hooks/useSocket'
import { useCallStore } from '../store/callStore'
import { useNavigate } from 'react-router-dom'
import { useToast } from '@/context/ToastContext'

export function useCall() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const socket = useSocket()

  const startCall = ({ conversationId, type, targetUserId }) => {
    console.log("Attempting to start call...");
    const timeout = setTimeout(() => {
      console.error("Call creation timed out");
      showToast("Server timed out. Please try again.", "error");
    }, 10000); // 10s timeout

    socket?.once('call:created', ({ callId }) => {
      clearTimeout(timeout);
      console.log("Call created!", callId);
      useCallStore.getState().setActiveCall({ callId, conversationId, type, isInitiator: true })
      navigate(`/calls/${callId}`)
    })
    socket?.emit('call:start', { conversationId, type, targetUserId })
  }

  const acceptCall = (callId) => {
    socket?.emit('call:accept', { callId })
    const { incomingCall } = useCallStore.getState()
    if (incomingCall) {
      useCallStore.getState().setActiveCall({
        callId,
        conversationId: incomingCall.conversationId,
        type: incomingCall.type,
        isInitiator: false,
      })
      useCallStore.getState().clearIncomingCall()
      navigate(`/calls/${callId}`)
    }
  }

  const rejectCall = (callId) => {
    socket?.emit('call:reject', { callId })
    useCallStore.getState().clearIncomingCall()
  }

  const endCall = (callId) => {
    socket?.emit('call:end', { callId })
    useCallStore.getState().clearActiveCall()
    navigate(-1)
  }

  return { startCall, acceptCall, rejectCall, endCall }
}