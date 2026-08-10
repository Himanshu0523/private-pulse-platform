import { useEffect } from 'react'
import { useSocket } from '@/hooks/useSocket'
import { useCallStore } from '../store/callStore'
import { useNavigate } from 'react-router-dom'
import { useToast } from '@/context/ToastContext'
import EVENTS from '@/constants/socketEvents'


export function useCallSocket() {
  const socket = useSocket()
  const navigate = useNavigate()
  const { showToast } = useToast()

  useEffect(() => {
    if (!socket) return

    // ─── Incoming call ─────────────────────────────────────────────
    const handleIncoming = ({ callId, from, conversationId, type }) => {
      useCallStore.setState({ incomingCall: { callId, from, conversationId, type } })
      // 'from' is a userId string from the server, not a user object
      const callerLabel = typeof from === 'object' ? (from.displayName || from.username || 'Someone') : 'Someone'
      showToast(`Incoming ${type} call from ${callerLabel}`, 'info')
    }

    // ─── Call accepted (callee accepted → initiator receives this) ─
    const handleAccepted = ({ callId, conversationId, type }) => {
      // If we're the initiator waiting, set active call and go to call screen
      const currentActive = useCallStore.getState().activeCall
      if (currentActive?.callId === callId) {
        // Already have activeCall set (initiator flow), just navigate
        navigate(`/calls/${callId}`)
      } else {
        // Edge case: set active call if not already set
        useCallStore.getState().setActiveCall({
          callId,
          conversationId,
          type,
          isInitiator: true,
        })
        navigate(`/calls/${callId}`)
      }
    }

    // ─── Call rejected ──────────────────────────────────────────────
    const handleRejected = () => {
      useCallStore.getState().clearIncomingCall()
      useCallStore.getState().clearActiveCall()
      showToast('Call rejected', 'warning')
      navigate('/dashboard')
    }

    // ─── Call ended ─────────────────────────────────────────────────
    const handleEnded = ({ duration }) => {
      useCallStore.getState().clearActiveCall()
      const durationText = duration ? `${duration}s` : '0s'
      showToast(`Call ended (${durationText})`, 'info')
      navigate('/dashboard')
    }

    // ─── Call missed ────────────────────────────────────────────────
    const handleMissed = () => {
      useCallStore.getState().clearIncomingCall()
      showToast('Missed call', 'warning')
    }

    // ─── Call error ─────────────────────────────────────────────────
    const handleError = ({ message }) => {
      showToast(message || 'Call error', 'error')
    }

    socket.on(EVENTS.CALL_INCOMING, handleIncoming)
    socket.on(EVENTS.CALL_ACCEPTED, handleAccepted)
    socket.on(EVENTS.CALL_REJECTED, handleRejected)
    socket.on(EVENTS.CALL_ENDED, handleEnded)
    socket.on(EVENTS.CALL_MISSED, handleMissed)
    socket.on(EVENTS.CALL_ERROR, handleError)

    return () => {
      socket.off(EVENTS.CALL_INCOMING, handleIncoming)
      socket.off(EVENTS.CALL_ACCEPTED, handleAccepted)
      socket.off(EVENTS.CALL_REJECTED, handleRejected)
      socket.off(EVENTS.CALL_ENDED, handleEnded)
      socket.off(EVENTS.CALL_MISSED, handleMissed)
      socket.off(EVENTS.CALL_ERROR, handleError)
    }
  }, [socket, navigate, showToast])
}