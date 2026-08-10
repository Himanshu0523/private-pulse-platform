import { useNavigate, useLocation } from 'react-router-dom'
import { useCallStore } from '../store/callStore'
import { useCall } from '../hooks/useCall'
import { PhoneOff, Mic, MicOff, Maximize2 } from 'lucide-react'

export default function ActiveCallBanner() {
  const navigate = useNavigate()
  const location = useLocation()
  const activeCall = useCallStore((s) => s.activeCall)
  const micMuted = useCallStore((s) => s.micMuted)
  const toggleMic = useCallStore((s) => s.toggleMic)
  const { endCall } = useCall()

  // Only show banner if activeCall exists and user is NOT on the full call screen page
  const isCallScreen = location.pathname.startsWith('/calls/') &&
    location.pathname !== '/calls' &&
    location.pathname !== '/calls/history' &&
    location.pathname !== '/calls/scheduled'

  if (!activeCall || isCallScreen) return null

  return (
    <div className="fixed bottom-4 right-4 z-[990] flex items-center gap-3 rounded-2xl border border-primary/30 bg-surface/95 backdrop-blur-md p-3 px-4 shadow-2xl animate-slideUp">
      <div className="flex items-center gap-2">
        <span className="relative flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500" />
        </span>
        <span className="text-xs font-semibold text-text">
          Call in Progress ({activeCall.type || 'video'})
        </span>
      </div>

      <div className="flex items-center gap-1.5 ml-2">
        <button
          onClick={toggleMic}
          className={`p-2 rounded-xl transition-colors ${
            micMuted ? 'bg-red-500/20 text-red-500' : 'bg-background hover:bg-surface-hover text-text'
          }`}
          title={micMuted ? 'Unmute Mic' : 'Mute Mic'}
        >
          {micMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>

        <button
          onClick={() => navigate(`/calls/${activeCall.callId}`)}
          className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primaryHover transition-colors shadow-md"
        >
          <Maximize2 className="h-3.5 w-3.5" /> Open Call
        </button>

        <button
          onClick={() => endCall(activeCall.callId)}
          className="p-2 rounded-xl bg-red-500/20 text-red-500 hover:bg-red-500 hover:text-white transition-colors"
          title="End Call"
        >
          <PhoneOff className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
