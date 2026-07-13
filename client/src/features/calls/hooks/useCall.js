import { getSocket } from '@/services/socket'
import { useCallStore } from '../store/callStore'
import { useNavigate } from 'react-router-dom'
import { useToast } from '@/context/ToastContext'

export function useCall() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const socket = getSocket()

  const startCall = ({ conversationId, type, targetUserId }) => {
    // Server emits 'call:created' as an event (not a callback), so listen once for it
    socket?.once('call:created', ({ callId }) => {
      useCallStore.getState().setActiveCall({ callId, conversationId, type, isInitiator: true })
      navigate(`/call/${callId}`)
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
      navigate(`/call/${callId}`)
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