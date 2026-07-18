import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useCallStore } from '@/features/calls/store/callStore'
import useWebRTC from '@/hooks/useWebRTC'
import VideoGrid from '@/features/calls/components/VideoGrid'
import CallControls from '@/features/calls/components/CallControls'
import FileSharePanel from '@/features/calls/components/FileSharePanel'
import WhiteboardPanel from '@/features/whiteboard/components/WhiteboardPanel'
import { useSocket } from '@/hooks/useSocket'

export default function CallScreenPage() {
  const { callId } = useParams()
  
  const {
    localStream,
    remoteStreams,
    screenStream,
    startScreenShare,
    stopScreenShare,
  } = useWebRTC(callId)

  const activeCall = useCallStore((s) => s.activeCall)
  const addSharedFile = useCallStore((s) => s.addSharedFile)
  const setLocalStream = useCallStore((s) => s.setLocalStream)
  const setScreenStream = useCallStore((s) => s.setScreenStream)
  const clearScreenStream = useCallStore((s) => s.clearScreenStream)
  
  const socket = useSocket()
  const [showFiles, setShowFiles] = useState(false)
  const [showWhiteboard, setShowWhiteboard] = useState(false)

  // Sync useWebRTC state to useCallStore so VideoGrid can render them
  useEffect(() => {
    setLocalStream(localStream)
  }, [localStream, setLocalStream])

  useEffect(() => {
    if (screenStream) {
      setScreenStream(screenStream)
    } else {
      clearScreenStream()
    }
  }, [screenStream, setScreenStream, clearScreenStream])

  useEffect(() => {
    // Update remote streams in store based on useWebRTC remoteStreams map
    // The store uses addRemoteStream/removeRemoteStream
    // We can just iterate and add/remove as needed.
    const currentProducerIds = Object.keys(useCallStore.getState().remoteStreams)
    const newProducerIds = Object.keys(remoteStreams)

    newProducerIds.forEach(id => {
      if (!currentProducerIds.includes(id)) {
        useCallStore.getState().addRemoteStream(id, remoteStreams[id])
      }
    })

    currentProducerIds.forEach(id => {
      if (!newProducerIds.includes(id)) {
        useCallStore.getState().removeRemoteStream(id)
      }
    })
  }, [remoteStreams])

  useEffect(() => {
    if (!socket) return;
    const handleFileReceived = ({ file }) => {
      addSharedFile(file);
    };
    socket.on('call:file:received', handleFileReceived);
    return () => {
      socket.off('call:file:received', handleFileReceived);
    };
  }, [socket, addSharedFile]);

  if (!activeCall) {
    return <div className="flex h-screen items-center justify-center text-white bg-black">Connecting to call...</div>
  }

  return (
    <div className="flex h-screen bg-black">
      <div className="flex flex-col flex-1 relative overflow-hidden">
        <VideoGrid />
        
        {showWhiteboard && (
          <WhiteboardPanel 
            roomId={callId} 
            onClose={() => setShowWhiteboard(false)} 
          />
        )}

        <div className="z-50">
          <CallControls 
            callId={callId} 
            showFiles={showFiles} 
            toggleFiles={() => setShowFiles(!showFiles)} 
            showWhiteboard={showWhiteboard}
            toggleWhiteboard={() => setShowWhiteboard(!showWhiteboard)}
            startScreenShare={startScreenShare}
            stopScreenShare={stopScreenShare}
          />
        </div>
      </div>
      {showFiles && (
        <FileSharePanel onClose={() => setShowFiles(false)} />
      )}
    </div>
  )
}