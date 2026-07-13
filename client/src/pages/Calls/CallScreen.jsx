import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useCallStore } from '@/features/calls/store/callStore'
import { useMediasoup } from '@/features/calls/hooks/useMediasoup'
import VideoGrid from '@/features/calls/components/VideoGrid'
import CallControls from '@/features/calls/components/CallControls'

export default function CallScreenPage() {
  const { callId } = useParams()
  const { joinRoom, closeAll } = useMediasoup(callId)
  const activeCall = useCallStore((s) => s.activeCall)

  useEffect(() => {
    joinRoom()
    return () => {
      closeAll()
    }
  }, [callId])

  if (!activeCall) {
    return <div className="flex h-screen items-center justify-center text-white bg-black">Connecting...</div>
  }

  return (
    <div className="flex flex-col h-screen bg-black">
      <VideoGrid />
      <CallControls callId={callId} />
    </div>
  )
}