import { useWhiteboardSocket } from '../hooks/useWhiteboardSocket'
import WhiteboardCanvas from './WhiteboardCanvas'
import WhiteboardToolbar from './WhiteboardToolbar'
import { X } from 'lucide-react'

export default function WhiteboardPanel({ roomId, onClose }) {
  // Initiates socket connection and event listeners for the whiteboard
  useWhiteboardSocket(roomId)

  return (
    <div className="absolute inset-0 z-40 bg-gray-900 flex flex-col">
      <div className="flex justify-between items-center p-3 border-b border-gray-800 bg-gray-900 shadow-md">
        <h2 className="text-white text-lg font-semibold ml-4">Collaborative Whiteboard</h2>
        <button 
          onClick={onClose} 
          className="p-2 bg-gray-800 text-white hover:bg-red-600 rounded-full transition-colors mr-4"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="flex-1 relative">
        <WhiteboardToolbar roomId={roomId} />
        <WhiteboardCanvas roomId={roomId} />
      </div>
    </div>
  )
}
