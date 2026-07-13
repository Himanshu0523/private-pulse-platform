import { useParams } from 'react-router-dom'
import { useWhiteboardSocket } from '@/features/whiteboard/hooks/useWhiteboardSocket'
import WhiteboardCanvas from '@/features/whiteboard/components/WhiteboardCanvas'
import WhiteboardToolbar from '@/features/whiteboard/components/WhiteboardToolbar'

export default function WhiteboardPage() {
  const { whiteboardId } = useParams()
  useWhiteboardSocket(whiteboardId)

  return (
    <div className="h-screen w-screen relative overflow-hidden">
      <WhiteboardToolbar roomId={whiteboardId} />
      <WhiteboardCanvas roomId={whiteboardId} />
    </div>
  )
}