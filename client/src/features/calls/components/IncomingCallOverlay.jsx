import { useCallStore } from '../store/callStore'
import { useCall } from '../hooks/useCall'
import { Phone, PhoneOff } from 'lucide-react'

export default function IncomingCallOverlay() {
  const incomingCall = useCallStore((s) => s.incomingCall)
  const { acceptCall, rejectCall } = useCall()

  if (!incomingCall) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70">
      <div className="bg-white dark:bg-gray-800 rounded-xl p-8 text-center shadow-lg max-w-sm w-full">
        <h2 className="text-xl font-bold mb-2">Incoming {incomingCall.type} call</h2>
        <p className="text-gray-500 mb-6">{incomingCall.from?.displayName || 'Unknown'}</p>
        <div className="flex justify-center gap-4">
          <button
            onClick={() => acceptCall(incomingCall.callId)}
            className="bg-green-500 hover:bg-green-600 text-white rounded-full p-4"
          >
            <Phone className="w-6 h-6" />
          </button>
          <button
            onClick={() => rejectCall(incomingCall.callId)}
            className="bg-red-500 hover:bg-red-600 text-white rounded-full p-4"
          >
            <PhoneOff className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  )
}