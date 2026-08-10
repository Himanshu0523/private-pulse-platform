import { useEffect } from 'react'
import { useCallStore } from '../store/callStore'
import { useCall } from '../hooks/useCall'
import { Phone, PhoneOff, Video } from 'lucide-react'
import { startRingtone, stopRingtone } from '@/utils/soundEffects'

export default function IncomingCallOverlay() {
  const incomingCall = useCallStore((s) => s.incomingCall)
  const { acceptCall, rejectCall } = useCall()

  useEffect(() => {
    if (incomingCall) {
      startRingtone()
    } else {
      stopRingtone()
    }
    return () => {
      stopRingtone()
    }
  }, [incomingCall])

  if (!incomingCall) return null

  // 'from' may be a user object or just a userId string depending on the server payload
  const fromData = incomingCall.from
  const callerName = typeof fromData === 'object'
    ? (fromData?.displayName || fromData?.username || 'Incoming Call')
    : 'Incoming Call'
  const callerAvatar = typeof fromData === 'object' ? fromData?.avatar : null
  const isVideo = incomingCall.type === 'video'

  const handleAccept = () => {
    stopRingtone()
    acceptCall(incomingCall.callId)
  }

  const handleReject = () => {
    stopRingtone()
    rejectCall(incomingCall.callId)
  }

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/80 backdrop-blur-md animate-fadeIn">
      {/* Pulsing ring effect */}
      <div className="relative flex flex-col items-center gap-6 rounded-3xl border border-primary/20 bg-surface/95 p-8 text-center shadow-2xl max-w-sm w-full mx-4">
        {/* Animated rings */}
        <div className="relative flex items-center justify-center">
          <span className="absolute h-28 w-28 rounded-full bg-primary/20 animate-ping" />
          <span className="absolute h-36 w-36 rounded-full bg-primary/10 animate-ping" style={{ animationDelay: '200ms' }} />
          {callerAvatar ? (
            <img
              src={callerAvatar}
              alt={callerName}
              className="relative h-24 w-24 rounded-full object-cover ring-4 ring-primary/40 shadow-lg"
            />
          ) : (
            <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primaryHover ring-4 ring-primary/40 text-white text-3xl font-bold shadow-lg">
              {callerName.substring(0, 2).toUpperCase()}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary flex items-center justify-center gap-1.5">
            {isVideo ? <Video className="h-4 w-4" /> : <Phone className="h-4 w-4" />}
            Incoming {incomingCall.type} call
          </p>
          <h2 className="text-2xl font-bold text-text">{callerName}</h2>
          <p className="text-xs text-muted">Tap accept to join video room</p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-8 mt-4">
          {/* Decline */}
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={handleReject}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500 text-white shadow-xl shadow-red-500/30 hover:bg-red-600 active:scale-95 transition-all"
              title="Decline Call"
            >
              <PhoneOff className="h-7 w-7" />
            </button>
            <span className="text-xs font-medium text-muted">Decline</span>
          </div>

          {/* Accept */}
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={handleAccept}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-green-500 text-white shadow-xl shadow-green-500/30 hover:bg-green-600 active:scale-95 transition-all animate-bounce"
              title="Accept Call"
            >
              <Phone className="h-7 w-7" />
            </button>
            <span className="text-xs font-medium text-muted">Accept</span>
          </div>
        </div>
      </div>
    </div>
  )
}