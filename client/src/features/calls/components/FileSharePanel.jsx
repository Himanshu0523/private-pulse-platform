import { X, FileIcon, Download } from 'lucide-react'
import { useCallStore } from '../store/callStore'
import { useSocket } from '@/hooks/useSocket'
import FileUpload from '@/features/files/components/FileUpload'
import EVENTS from '@/constants/socketEvents'

export default function FileSharePanel({ onClose }) {
  const activeCall = useCallStore((s) => s.activeCall)
  const sharedFiles = useCallStore((s) => s.sharedFiles)
  const addSharedFile = useCallStore((s) => s.addSharedFile)
  const socket = useSocket()

  return (
    <div className="w-80 bg-gray-900 border-l border-gray-800 flex flex-col h-full">
      <div className="p-4 border-b border-gray-800 flex justify-between items-center">
        <h2 className="text-lg font-semibold text-white">Shared Files</h2>
        <button onClick={onClose} className="p-1 text-gray-400 hover:text-white rounded-full hover:bg-gray-800">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {sharedFiles.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <FileIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No files shared in this call yet.</p>
          </div>
        ) : (
          sharedFiles.map((file, idx) => (
            <div key={idx} className="bg-gray-800 p-3 rounded-lg flex items-start gap-3">
              <FileIcon className="w-8 h-8 text-primary-400 shrink-0" />
              <div className="overflow-hidden flex-1">
                <p className="text-sm text-white font-medium truncate">{file.name || file.originalName || 'File'}</p>
                <p className="text-xs text-gray-400">
                  {file.size ? (file.size / 1024).toFixed(1) + ' KB' : 'Unknown size'}
                </p>
              </div>
              <a 
                href={file.url || file.previewUrl} 
                target="_blank" 
                rel="noreferrer"
                className="p-2 bg-gray-700 rounded text-white hover:bg-primary-600 shrink-0"
              >
                <Download className="w-4 h-4" />
              </a>
            </div>
          ))
        )}
      </div>

      <div className="p-4 border-t border-gray-800">
        <FileUpload 
          conversationId={activeCall?.conversationId} 
          onSuccess={(file) => {
            addSharedFile(file)
            socket?.emit(EVENTS.CALL_FILE_SHARE, { callId: activeCall?.callId, file })
          }}
        />
      </div>
    </div>
  )
}
