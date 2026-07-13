import { useCallStore } from '../store/callStore'
import { useCall } from '../hooks/useCall'
import { Mic, MicOff, Video, VideoOff, PhoneOff } from 'lucide-react'

export default function CallControls({ callId }) {
  const { micMuted, cameraOff, toggleMic, toggleCamera } = useCallStore()
  const { endCall } = useCall()

  return (
    <div className="flex justify-center gap-4 p-3 bg-gray-900">
      <button onClick={toggleMic} className="p-3 rounded-full bg-gray-700 hover:bg-gray-600">
        {micMuted ? <MicOff className="w-6 h-6 text-red-400" /> : <Mic className="w-6 h-6 text-white" />}
      </button>
      <button onClick={() => endCall(callId)} className="p-3 rounded-full bg-red-600 hover:bg-red-700">
        <PhoneOff className="w-6 h-6 text-white" />
      </button>
      <button onClick={toggleCamera} className="p-3 rounded-full bg-gray-700 hover:bg-gray-600">
        {cameraOff ? <VideoOff className="w-6 h-6 text-red-400" /> : <Video className="w-6 h-6 text-white" />}
      </button>
    </div>
  )
}