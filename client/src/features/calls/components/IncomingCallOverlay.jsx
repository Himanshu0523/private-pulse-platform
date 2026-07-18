import { useCallStore } from '../store/callStore'
import { useCall } from '../hooks/useCall'
import { Phone, PhoneOff, Video } from 'lucide-react'

export default function IncomingCallOverlay() {
  const incomingCall = useCallStore((s) => s.incomingCall)
  const { acceptCall, rejectCall } = useCall()
   console.log('🔥 Overlay is rendering, incomingCall =', incomingCall);
  
  if (!incomingCall) return null

  const callerName = incomingCall.from?.displayName || incomingCall.from?.username || 'Unknown'
  const callerAvatar = incomingCall.from?.avatar
  const isVideo = incomingCall.type === 'video'

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fadeIn">
      {/* Pulsing ring effect */}
      <div className="relative flex flex-col items-center gap-6 rounded-3xl border border-border bg-surface p-10 text-center shadow-2xl max-w-sm w-full mx-4">
        {/* Animated rings */}
        <div className="relative">
          <span className="absolute inset-0 rounded-full bg-primary/20 animate-ping" />
          <span className="absolute inset-[-8px] rounded-full bg-primary/10 animate-ping" style={{ animationDelay: '150ms' }} />
          {callerAvatar ? (
            <img
              src={callerAvatar}
              alt={callerName}
              className="relative h-20 w-20 rounded-full object-cover ring-4 ring-primary/30"
            />
          ) : (
            <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primaryHover ring-4 ring-primary/30 text-white text-2xl font-bold">
              {callerName.substring(0, 2).toUpperCase()}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <p className="text-xs uppercase tracking-widest text-muted mb-1 flex items-center justify-center gap-1.5">
            {isVideo ? <Video className="h-3 w-3" /> : <Phone className="h-3 w-3" />}
            Incoming {incomingCall.type} call
          </p>
          <h2 className="text-2xl font-bold text-text">{callerName}</h2>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-8 mt-2">
          {/* Reject */}
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={() => rejectCall(incomingCall.callId)}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500 text-white shadow-lg shadow-red-500/30 hover:bg-red-600 active:scale-95 transition-all"
            >
              <PhoneOff className="h-6 w-6" />
            </button>
            <span className="text-xs text-muted">Decline</span>
          </div>

          {/* Accept */}
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={() => acceptCall(incomingCall.callId)}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-green-500 text-white shadow-lg shadow-green-500/30 hover:bg-green-600 active:scale-95 transition-all"
            >
              <Phone className="h-6 w-6" />
            </button>
            <span className="text-xs text-muted">Accept</span>
          </div>
        </div>
      </div>
    </div>
  )
}