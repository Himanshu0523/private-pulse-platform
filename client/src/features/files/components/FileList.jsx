import { useState } from 'react'
import { useFiles } from '../hooks/useFiles'
import { useDeleteFile } from '../hooks/useDeleteFile'
import { getFilePreviewUrl, getFileDownloadUrl } from '../api/files'
import { useAuthStore } from '@/store/authStore'
import { FileText, Download, Trash2 } from 'lucide-react'
import FilePreviewModal from './FilePreviewModal'

export default function FileList({ conversationId }) {
  const { data: files, isLoading, error } = useFiles(conversationId)
  const deleteMutation = useDeleteFile(conversationId)
  const [previewFile, setPreviewFile] = useState(null)
  const user = useAuthStore((s) => s.user)

  if (isLoading) return <div className="text-center py-4">Loading files...</div>
  if (error) return <div className="text-red-500">Error loading files.</div>

  return (
    <div className="space-y-2">
      {files?.length === 0 && <p className="text-gray-500">No files shared yet.</p>}
      {files?.map((file) => (
        <div key={file._id} className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <FileText className="w-6 h-6 text-gray-400 shrink-0" />
            <div className="min-w-0">
              <p className="font-medium truncate">{file.originalName}</p>
              <p className="text-xs text-gray-500">
                {(file.size / 1024).toFixed(1)} KB – by {file.uploader?.displayName || 'Unknown'}
              </p>
            </div>
          </div>
          <div className="flex gap-2 ml-2">
            <button
              onClick={() => setPreviewFile(file)}
              className="text-primary-600 hover:underline text-sm"
            >
              Preview
            </button>
            <a
              href={getFileDownloadUrl(file._id)}
              className="text-primary-600 hover:underline text-sm flex items-center gap-1"
            >
              <Download className="w-4 h-4" /> Download
            </a>
            {user?._id === file.uploader?._id && (
              <button
                onClick={() => deleteMutation.mutate(file._id)}
                className="text-red-500 hover:underline text-sm flex items-center gap-1"
                disabled={deleteMutation.isPending}
              >
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            )}
          </div>
        </div>
      ))}
      {previewFile && (
        <FilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
      )}
    </div>
  )
}