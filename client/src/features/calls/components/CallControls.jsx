import { useCallStore } from '../store/callStore'
import { useCall } from '../hooks/useCall'
import { Mic, MicOff, Video, VideoOff, PhoneOff, Monitor, MonitorOff, Files, PenTool } from 'lucide-react'

export default function CallControls({ callId, showFiles, toggleFiles, showWhiteboard, toggleWhiteboard, startScreenShare, stopScreenShare }) {
  const { micMuted, cameraOff, toggleMic, toggleCamera, isScreenSharing } = useCallStore()
  const { endCall } = useCall()

  return (
    <div className="flex justify-center gap-4 p-3 bg-gray-900 border-t border-gray-800">
      <button onClick={toggleMic} className="p-3 rounded-full bg-gray-700 hover:bg-gray-600 transition-colors">
        {micMuted ? <MicOff className="w-6 h-6 text-red-400" /> : <Mic className="w-6 h-6 text-white" />}
      </button>
      <button onClick={toggleCamera} className="p-3 rounded-full bg-gray-700 hover:bg-gray-600 transition-colors">
        {cameraOff ? <VideoOff className="w-6 h-6 text-red-400" /> : <Video className="w-6 h-6 text-white" />}
      </button>
      <button onClick={isScreenSharing ? stopScreenShare : startScreenShare} className="p-3 rounded-full bg-gray-700 hover:bg-gray-600 transition-colors">
        {isScreenSharing ? <MonitorOff className="w-6 h-6 text-amber-400" /> : <Monitor className="w-6 h-6 text-white" />}
      </button>
      <button 
        onClick={toggleWhiteboard} 
        className={`p-3 rounded-full transition-colors ${showWhiteboard ? 'bg-primary-600 hover:bg-primary-700' : 'bg-gray-700 hover:bg-gray-600'}`}
        title="Toggle Whiteboard"
      >
        <PenTool className="w-6 h-6 text-white" />
      </button>
      <button 
        onClick={toggleFiles} 
        className={`p-3 rounded-full transition-colors ${showFiles ? 'bg-primary-600 hover:bg-primary-700' : 'bg-gray-700 hover:bg-gray-600'}`}
        title="Toggle Files"
      >
        <Files className="w-6 h-6 text-white" />
      </button>
      <button onClick={() => endCall(callId)} className="p-3 rounded-full bg-red-600 hover:bg-red-700 transition-colors">
        <PhoneOff className="w-6 h-6 text-white" />
      </button>
    </div>
  )
}