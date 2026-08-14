import { useRef, useEffect } from 'react'
import { useCallStore } from '../store/callStore'
import { useAuthStore } from '@/store/authStore'

const RemoteParticipant = ({ data, isMainScreen = false }) => {
  const videoRef = useRef()
  
  const label = data.user?.displayName 
    ? data.user.displayName
    : (data.userId ? `User: ${data.userId.substring(0, 5)}...` : 'Remote')

  useEffect(() => {
    if (videoRef.current && data?.stream) {
      if (videoRef.current.srcObject !== data.stream) {
        videoRef.current.srcObject = data.stream
      }
      videoRef.current.play().catch((err) => {
        console.warn('Autoplay prevented or video play error:', err)
      })
    }
  }, [data?.stream])

  return (
    <div className={`relative bg-gray-800 rounded-lg overflow-hidden shadow-lg ring-1 ring-white/10 ${isMainScreen ? 'flex-1 items-center justify-center' : 'aspect-video'}`}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className={isMainScreen ? "max-w-full max-h-full object-contain" : "w-full h-full object-cover"}
      />
      <div className="absolute bottom-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded shadow flex items-center gap-2">
        {data.user?.avatar && (
          <img src={data.user.avatar} alt={label} className="w-4 h-4 rounded-full object-cover" />
        )}
        <span>{data.isScreen ? `${label}'s Screen` : label}</span>
      </div>
    </div>
  )
}

export default function VideoGrid() {
  const localStream = useCallStore((s) => s.localStream)
  const remoteStreams = useCallStore((s) => s.remoteStreams)
  const screenStream = useCallStore((s) => s.screenStream)
  const currentUser = useAuthStore((s) => s.user)
  
  const localVideoRef = useRef()
  const screenVideoRef = useRef()

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream
    }
  }, [localStream])

  useEffect(() => {
    if (screenVideoRef.current && screenStream) {
      screenVideoRef.current.srcObject = screenStream
    }
  }, [screenStream])

  // Find active screen share
  const remoteScreenShareEntry = Object.entries(remoteStreams).find(([, data]) => data?.isScreen)
  const hasActiveScreenShare = !!screenStream || !!remoteScreenShareEntry

  // Separate non-screen streams
  const remoteCameraStreams = Object.entries(remoteStreams).filter(([, data]) => !data?.isScreen)

  return (
    <div className={`flex-1 flex flex-col md:flex-row gap-2 p-4 bg-black overflow-hidden`}>
      
      {/* Main Screen Share View (if any) */}
      {hasActiveScreenShare && (
        <div className="flex-1 relative bg-gray-900 rounded-lg overflow-hidden flex items-center justify-center">
          {screenStream ? (
            <>
              <video
                ref={screenVideoRef}
                autoPlay
                playsInline
                muted
                className="max-w-full max-h-full object-contain"
              />
              <span className="absolute bottom-4 left-4 bg-black/60 text-white text-sm px-3 py-1.5 rounded-md font-medium">
                Your Screen
              </span>
            </>
          ) : (
             <RemoteParticipant id={remoteScreenShareEntry[0]} data={remoteScreenShareEntry[1]} isMainScreen={true} />
          )}
        </div>
      )}

      {/* Video Thumbnails Area (or grid if no screen share) */}
      <div className={`flex ${hasActiveScreenShare ? 'md:flex-col md:w-64 gap-2 overflow-y-auto' : 'flex-1 grid grid-cols-2 md:grid-cols-3 gap-4 content-start'}`}>
        
        {/* Local Camera */}
        <div className="relative bg-gray-800 rounded-lg overflow-hidden aspect-video shadow-lg ring-1 ring-white/10">
          <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          <div className="absolute bottom-2 left-2 bg-black/50 text-white text-xs px-2 py-1 rounded shadow flex items-center gap-2">
            {currentUser?.avatar && (
              <img src={currentUser.avatar} alt="You" className="w-4 h-4 rounded-full object-cover" />
            )}
            <span>You</span>
          </div>
        </div>
        
        {/* Remote Cameras */}
        {remoteCameraStreams.map(([id, data]) => (
          <RemoteParticipant key={id} data={data} />
        ))}
      </div>
      
    </div>
  )
}