import { getFilePreviewUrl } from '../api/files'

export default function FilePreviewModal({ file, onClose }) {
  const previewUrl = getFilePreviewUrl(file._id)
  const isImage = file.mimetype?.startsWith('image/')

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-900 rounded-lg w-11/12 max-w-4xl max-h-[90vh] overflow-hidden relative">
        <button
          onClick={onClose}
          className="absolute top-2 right-2 z-10 bg-gray-800 text-white rounded-full p-1 hover:bg-gray-700"
        >
          ✕
        </button>
        <div className="p-2 h-full">
          {isImage ? (
            <img
              src={previewUrl}
              alt={file.originalName}
              className="max-h-[80vh] w-full object-contain rounded"
            />
          ) : (
            <iframe
              src={previewUrl}
              className="w-full h-[80vh] rounded"
              title={file.originalName}
            />
          )}
        </div>
        <div className="p-3 text-center text-sm text-gray-600 dark:text-gray-400">
          {file.originalName}
        </div>
      </div>
    </div>
  )
}