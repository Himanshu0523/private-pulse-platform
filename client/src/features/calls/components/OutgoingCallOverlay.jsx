import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useCallStore } from '../store/callStore'
import { useCall } from '../hooks/useCall'
import { Phone, PhoneOff, Video } from 'lucide-react'
import { startRingback, stopRingback } from '@/utils/soundEffects'

export default function OutgoingCallOverlay() {
  const activeCall = useCallStore((s) => s.activeCall)
  const incomingCall = useCallStore((s) => s.incomingCall)
  const location = useLocation()
  const { endCall } = useCall()

  // Show outgoing calling screen ONLY if:
  // 1. activeCall exists
  // 2. User is the initiator
  // 3. Not currently on the full call screen page (/calls/callId)
  // 4. No incoming call overlay active
  const isCallScreen = location.pathname.startsWith('/calls/') && location.pathname !== '/calls' && location.pathname !== '/calls/history' && location.pathname !== '/calls/scheduled'
  const isOutgoingPending = activeCall && activeCall.isInitiator && !isCallScreen && !incomingCall

  useEffect(() => {
    if (isOutgoingPending) {
      startRingback()
    } else {
      stopRingback()
    }
    return () => {
      stopRingback()
    }
  }, [isOutgoingPending])

  if (!isOutgoingPending) return null

  const targetName = activeCall.targetUser?.displayName || activeCall.targetUser?.username || 'User'
  const targetAvatar = activeCall.targetUser?.avatar
  const isVideo = activeCall.type === 'video'

  const handleCancel = () => {
    stopRingback()
    endCall(activeCall.callId)
  }

  return (
    <div className="fixed inset-0 z-[998] flex items-center justify-center bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative flex flex-col items-center gap-6 rounded-3xl border border-primary/20 bg-surface/95 p-8 text-center shadow-2xl max-w-sm w-full mx-4">
        {/* Animated rings */}
        <div className="relative flex items-center justify-center">
          <span className="absolute h-28 w-28 rounded-full bg-primary/20 animate-ping" />
          <span className="absolute h-36 w-36 rounded-full bg-primary/10 animate-ping" style={{ animationDelay: '300ms' }} />
          {targetAvatar ? (
            <img
              src={targetAvatar}
              alt={targetName}
              className="relative h-24 w-24 rounded-full object-cover ring-4 ring-primary/40 shadow-lg"
            />
          ) : (
            <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primaryHover ring-4 ring-primary/40 text-white text-3xl font-bold shadow-lg">
              {targetName.substring(0, 2).toUpperCase()}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary flex items-center justify-center gap-1.5">
            {isVideo ? <Video className="h-4 w-4" /> : <Phone className="h-4 w-4" />}
            Calling {targetName}…
          </p>
          <h2 className="text-2xl font-bold text-text">{targetName}</h2>
          <div className="flex gap-2 justify-center items-center text-primary pt-1">
            <span className="h-2 w-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="h-2 w-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="h-2 w-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>

        {/* Action Button */}
        <div className="flex flex-col items-center gap-2 mt-4">
          <button
            onClick={handleCancel}
            className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500 text-white shadow-xl shadow-red-500/30 hover:bg-red-600 active:scale-95 transition-all"
            title="Cancel Call"
          >
            <PhoneOff className="h-7 w-7" />
          </button>
          <span className="text-xs font-medium text-muted">Cancel Call</span>
        </div>
      </div>
    </div>
  )
}
