import { useEffect } from 'react'
import { useSocket } from '@/hooks/useSocket'
import { useCallStore } from '../store/callStore'
import { useNavigate } from 'react-router-dom'
import { useToast } from '@/context/ToastContext'


export function useCallSocket() {
  const socket = useSocket()
  const navigate = useNavigate()
  const { showToast } = useToast()

  useEffect(() => {
    if (!socket) return

    // Explicitly define handlers to ensure socket.off works correctly
    const handleIncoming = ({ callId, from, conversationId, type }) => {
      useCallStore.setState({ incomingCall: { callId, from, conversationId, type } })
      showToast(`Incoming ${type} call from ${from.displayName}`, 'info')
    }

    const handleRejected = () => {
      useCallStore.getState().clearIncomingCall()
      useCallStore.getState().clearActiveCall()
      showToast('Call rejected', 'warning')
      navigate('/dashboard') // Safer than -1
    }

    const handleEnded = ({ duration }) => {
      useCallStore.getState().clearActiveCall()
      showToast(`Call ended (${duration}s)`, 'info')
      navigate('/dashboard') // Safer than -1
    }

    const handleMissed = () => {
      useCallStore.getState().clearIncomingCall()
      showToast('Missed call', 'warning')
    }

    socket.on('call:incoming', handleIncoming)
    socket.on('call:rejected', handleRejected)
    socket.on('call:ended', handleEnded)
    socket.on('call:missed', handleMissed)

    return () => {
      socket.off('call:incoming', handleIncoming)
      socket.off('call:rejected', handleRejected)
      socket.off('call:ended', handleEnded)
      socket.off('call:missed', handleMissed)
    }
  }, [socket, navigate, showToast])
}