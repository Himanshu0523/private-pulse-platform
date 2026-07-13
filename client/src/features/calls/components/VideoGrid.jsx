import { useEffect, useRef } from 'react'
import { useCallStore } from '../store/callStore'

export default function VideoGrid() {
  const localStream = useCallStore((s) => s.localStream)
  const remoteStreams = useCallStore((s) => s.remoteStreams)
  const localVideoRef = useRef()
  const remoteVideoRefs = useRef({})

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream
    }
  }, [localStream])

  useEffect(() => {
    Object.entries(remoteStreams).forEach(([id, stream]) => {
      if (remoteVideoRefs.current[id]) {
        remoteVideoRefs.current[id].srcObject = stream
      }
    })
  }, [remoteStreams])

  return (
    <div className="flex-1 grid grid-cols-2 gap-2 p-4 bg-black">
      <div className="relative">
        <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover rounded" />
        <span className="absolute bottom-2 left-2 bg-black/50 text-white text-xs px-2 py-1 rounded">You</span>
      </div>
      {Object.keys(remoteStreams).map((id) => (
        <div key={id} className="relative">
          <video
            ref={(el) => (remoteVideoRefs.current[id] = el)}
            autoPlay
            playsInline
            className="w-full h-full object-cover rounded"
          />
          <span className="absolute bottom-2 left-2 bg-black/50 text-white text-xs px-2 py-1 rounded">Remote</span>
        </div>
      ))}
    </div>
  )
}