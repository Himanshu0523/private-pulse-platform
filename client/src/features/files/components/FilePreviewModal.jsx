import { useState, useEffect } from 'react'
import { fetchFilePreviewUrl } from '../api/files'
import { X, Download, ExternalLink, Loader2, FileText } from 'lucide-react'

export default function FilePreviewModal({ file, onClose }) {
  const [url, setUrl] = useState(null)
  const [loading, setLoading] = useState(true)

  const isImage = file?.mimetype?.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(file?.originalName || '')
  const isVideo = file?.mimetype?.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(file?.originalName || '')

  useEffect(() => {
    let active = true
    if (!file) return

    // If key/path is already a full URL (e.g. Cloudinary)
    if (file.r2Key?.startsWith('http')) {
      setUrl(file.r2Key)
      setLoading(false)
      return
    }

    fetchFilePreviewUrl(file._id)
      .then((resUrl) => {
        if (active) {
          setUrl(resUrl || file.r2Key)
          setLoading(false)
        }
      })
      .catch(() => {
        if (active) {
          setUrl(file.r2Key)
          setLoading(false)
        }
      })

    return () => { active = false }
  }, [file])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-surface dark:bg-gray-900 border border-border rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl relative">
        {/* Header */}
        <div className="p-4 border-b border-border flex items-center justify-between gap-3 bg-surface2/50 dark:bg-gray-800/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="w-5 h-5 text-primary shrink-0" />
            <h3 className="font-semibold text-text truncate">{file.originalName}</h3>
            {file.size && (
              <span className="text-xs text-muted font-mono shrink-0">
                ({(file.size / 1024).toFixed(1)} KB)
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {url && (
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                download={file.originalName}
                className="p-2 rounded-xl text-muted hover:text-text hover:bg-surface2 transition-colors"
                title="Download"
              >
                <Download className="w-5 h-5" />
              </a>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-muted hover:text-text hover:bg-surface2 transition-colors"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-4 flex-1 flex items-center justify-center overflow-auto min-h-[300px]">
          {loading ? (
            <div className="flex items-center gap-2 text-muted">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <span>Loading preview...</span>
            </div>
          ) : isImage && url ? (
            <img
              src={url}
              alt={file.originalName}
              className="max-h-[70vh] w-auto object-contain rounded-xl shadow-md"
            />
          ) : isVideo && url ? (
            <video
              src={url}
              controls
              autoPlay
              className="max-h-[70vh] w-full rounded-xl"
            />
          ) : url ? (
            <iframe
              src={url}
              className="w-full h-[70vh] rounded-xl border border-border"
              title={file.originalName}
            />
          ) : (
            <div className="text-center py-12 text-muted">
              <p>Preview not available for this file type.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}