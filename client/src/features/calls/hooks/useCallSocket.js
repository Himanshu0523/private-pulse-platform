import { useEffect } from 'react'
import { getSocket } from '@/services/socket'
import { useCallStore } from '../store/callStore'
import { useNavigate } from 'react-router-dom'
import { useToast } from '@/context/ToastContext'

export function useCallSocket() {
  const navigate = useNavigate()
  const { showToast } = useToast()

  useEffect(() => {
    const socket = getSocket()
    if (!socket) return

    socket.on('call:incoming', ({ callId, from, conversationId, type }) => {
      useCallStore.setState({
        incomingCall: { callId, from, conversationId, type },
      })
      // Show notification
      showToast(`Incoming ${type} call from ${from.displayName}`, 'info')
    })

    socket.on('call:accepted', ({ callId, answeredBy }) => {
      // If we are initiator, this means the other user accepted
      // Navigate to call screen? Actually we should already have navigated when we initiated.
      // We'll just update active call status if needed.
    })

    socket.on('call:rejected', ({ callId, rejectedBy }) => {
      useCallStore.getState().clearIncomingCall()
      useCallStore.getState().clearActiveCall()
      showToast('Call rejected', 'warning')
      navigate(-1)  // go back to chat
    })

    socket.on('call:missed', ({ callId }) => {
      useCallStore.getState().clearIncomingCall()
      useCallStore.getState().clearActiveCall()
      showToast('Missed call', 'warning')
    })

    socket.on('call:ended', ({ callId, duration }) => {
      useCallStore.getState().clearActiveCall()
      showToast(`Call ended (${duration}s)`, 'info')
      navigate(-1)
    })

    return () => {
      socket.off('call:incoming')
      socket.off('call:accepted')
      socket.off('call:rejected')
      socket.off('call:missed')
      socket.off('call:ended')
    }
  }, [])
}