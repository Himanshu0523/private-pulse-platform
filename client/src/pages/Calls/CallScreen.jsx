import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useCallStore } from '@/features/calls/store/callStore'
import { useMediasoup } from '@/features/calls/hooks/useMediasoup'
import { getCallDetails } from '@/features/calls/api/calls'
import VideoGrid from '@/features/calls/components/VideoGrid'
import CallControls from '@/features/calls/components/CallControls'
import FileSharePanel from '@/features/calls/components/FileSharePanel'
import WhiteboardPanel from '@/features/whiteboard/components/WhiteboardPanel'
import { useSocket } from '@/hooks/useSocket'
import EVENTS from '@/constants/socketEvents'
import { ArrowLeft, Loader2 } from 'lucide-react'

export default function CallScreenPage() {
  const { callId } = useParams()
  const navigate = useNavigate()
  const socket = useSocket()

  // useMediasoup writes directly to callStore — no manual sync needed
  const { joinRoom, closeAll, startScreenShare, stopScreenShare } = useMediasoup(callId)

  const activeCall = useCallStore((s) => s.activeCall)
  const setActiveCall = useCallStore((s) => s.setActiveCall)
  const addSharedFile = useCallStore((s) => s.addSharedFile)

  const [showFiles, setShowFiles] = useState(false)
  const [showWhiteboard, setShowWhiteboard] = useState(false)
  const joinedRef = useRef(false)

  // Restore activeCall state from callId on refresh or direct URL access
  useEffect(() => {
    if (!callId) return
    if (!activeCall) {
      getCallDetails(callId)
        .then((callData) => {
          if (callData) {
            setActiveCall({
              callId: callData._id || callData.id || callId,
              conversationId: callData.conversationId,
              type: callData.type || 'video',
              initiator: callData.initiator,
            })
          } else {
            setActiveCall({ callId, type: 'video' })
          }
        })
        .catch(() => {
          setActiveCall({ callId, type: 'video' })
        })
    }
  }, [callId, activeCall, setActiveCall])

  // Join the SFU room once on mount
  useEffect(() => {
    if (!callId || joinedRef.current) return
    joinedRef.current = true
    joinRoom()
    return () => {
      closeAll()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [callId])

  // Listen for call:ended / call:rejected so we leave the call screen
  useEffect(() => {
    if (!socket) return

    const handleEnded = () => {
      closeAll()
      useCallStore.getState().clearActiveCall()
      navigate('/dashboard')
    }

    const handleRejected = () => {
      closeAll()
      useCallStore.getState().clearActiveCall()
      useCallStore.getState().clearIncomingCall()
      navigate('/dashboard')
    }

    socket.on(EVENTS.CALL_ENDED, handleEnded)
    socket.on(EVENTS.CALL_REJECTED, handleRejected)

    return () => {
      socket.off(EVENTS.CALL_ENDED, handleEnded)
      socket.off(EVENTS.CALL_REJECTED, handleRejected)
    }
  }, [socket, closeAll, navigate])

  // File receive listener
  useEffect(() => {
    if (!socket) return
    const handleFileReceived = ({ file }) => {
      addSharedFile(file)
    }
    socket.on(EVENTS.CALL_FILE_RECEIVED, handleFileReceived)
    return () => {
      socket.off(EVENTS.CALL_FILE_RECEIVED, handleFileReceived)
    }
  }, [socket, addSharedFile])

  if (!activeCall) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-slate-950 text-white p-6">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm font-medium text-slate-300">Connecting to call...</p>
        <button
          onClick={() => navigate('/calls')}
          className="mt-2 flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-all shadow-lg active:scale-95"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Calls Hub</span>
        </button>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-black">
      <div className="flex flex-col flex-1 relative overflow-hidden">
        {/* Top Floating Control Bar with Back Button */}
        <div className="absolute top-4 left-4 z-50 flex items-center gap-3">
          <button
            onClick={() => navigate('/calls')}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/80 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md hover:bg-slate-800 hover:border-white/20 transition-all shadow-lg active:scale-95"
            title="Minimize call & back to calls hub"
          >
            <ArrowLeft className="h-4 w-4 text-primary" />
            <span>Back to Dashboard</span>
          </button>
          {activeCall?.type && (
            <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-300 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="capitalize">{activeCall.type} Call</span>
            </div>
          )}
        </div>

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