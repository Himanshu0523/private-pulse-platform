import { useState, useMemo } from 'react'
import { useFiles } from '../hooks/useFiles'
import { useDeleteFile } from '../hooks/useDeleteFile'
import { fetchFileDownloadUrl } from '../api/files'
import { useAuthStore } from '@/store/authStore'
import { FileText, Download, Trash2, Eye, Search, Image as ImageIcon, Film, File, Loader2 } from 'lucide-react'
import FilePreviewModal from './FilePreviewModal'

export default function FileList({ conversationId }) {
  const { data: files, isLoading, error } = useFiles(conversationId)
  const deleteMutation = useDeleteFile(conversationId)
  const [previewFile, setPreviewFile] = useState(null)
  const [search, setSearch] = useState('')
  const [activeTab, setActiveTab] = useState('all')
  const [downloadingId, setDownloadingId] = useState(null)
  const user = useAuthStore((s) => s.user)
  const currentUserId = user?._id || user?.id

  const handleDownload = async (file) => {
    try {
      setDownloadingId(file._id)
      let targetUrl = file.r2Key
      if (!targetUrl?.startsWith('http')) {
        targetUrl = await fetchFileDownloadUrl(file._id)
      }
      const link = document.createElement('a')
      link.href = targetUrl || '#'
      link.target = '_blank'
      link.rel = 'noreferrer'
      link.download = file.originalName
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (err) {
      console.error('Download error:', err)
    } finally {
      setDownloadingId(null)
    }
  }

  const filteredFiles = useMemo(() => {
    if (!files) return []
    return files.filter((f) => {
      const nameMatch = f.originalName?.toLowerCase().includes(search.toLowerCase())
      if (!nameMatch) return false

      if (activeTab === 'images') {
        return f.mimetype?.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(f.originalName || '')
      }
      if (activeTab === 'media') {
        return f.mimetype?.startsWith('video/') || f.mimetype?.startsWith('audio/') || /\.(mp4|webm|mp3|wav)$/i.test(f.originalName || '')
      }
      if (activeTab === 'docs') {
        return f.mimetype?.includes('pdf') || f.mimetype?.includes('word') || f.mimetype?.includes('text') || /\.(pdf|doc|docx|txt|zip)$/i.test(f.originalName || '')
      }
      return true
    })
  }, [files, search, activeTab])

  const getFileIcon = (file) => {
    const mime = file.mimetype || ''
    const name = file.originalName || ''
    if (mime.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp)$/i.test(name)) return <ImageIcon className="w-5 h-5 text-emerald-500" />
    if (mime.startsWith('video/') || /\.(mp4|webm)$/i.test(name)) return <Film className="w-5 h-5 text-purple-500" />
    if (mime.includes('pdf')) return <FileText className="w-5 h-5 text-rose-500" />
    return <File className="w-5 h-5 text-indigo-500" />
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
        <span>Loading files...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-500 text-sm text-center">
        Failed to load conversation files.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Search & Tabs Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        {/* Category Tabs */}
        <div className="flex p-1 bg-surface2/60 dark:bg-surface2/80 rounded-xl border border-border/60 text-xs font-medium self-start sm:self-auto">
          {[
            { id: 'all', label: 'All Files' },
            { id: 'images', label: 'Images' },
            { id: 'media', label: 'Media' },
            { id: 'docs', label: 'Documents' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === tab.id
                  ? 'bg-surface dark:bg-gray-800 text-primary shadow-sm font-semibold'
                  : 'text-muted hover:text-text'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative flex-1 max-w-xs">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search files..."
            className="w-full bg-surface2/60 dark:bg-surface2/70 border border-border/80 rounded-xl pl-9 pr-3 py-1.5 text-xs text-text placeholder:text-muted/60 focus:outline-none focus:border-primary transition-colors"
          />
        </div>
      </div>

      {/* File List Grid / Stack */}
      {filteredFiles.length === 0 ? (
        <div className="p-8 text-center bg-surface/50 dark:bg-gray-900/50 border border-border/60 rounded-2xl text-muted text-sm">
          No files found in this category.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredFiles.map((file) => (
            <div
              key={file._id}
              className="flex items-center justify-between p-3.5 bg-surface/80 dark:bg-surface/90 border border-border/80 rounded-2xl shadow-sm hover:shadow-md transition-all duration-200 backdrop-blur-md group"
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="p-2.5 rounded-xl bg-surface2/70 dark:bg-gray-800/80 border border-border/40 shrink-0">
                  {getFileIcon(file)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-text truncate group-hover:text-primary transition-colors">
                    {file.originalName}
                  </p>
                  <p className="text-[11px] text-muted truncate mt-0.5">
                    {(file.size / 1024).toFixed(1)} KB • {file.uploader?.displayName || 'User'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 ml-3 shrink-0">
                <button
                  onClick={() => setPreviewFile(file)}
                  className="p-2 rounded-xl text-muted hover:text-primary hover:bg-primary/10 transition-colors text-xs font-medium flex items-center gap-1"
                  title="Preview"
                >
                  <Eye className="w-4 h-4" />
                </button>

                <button
                  onClick={() => handleDownload(file)}
                  disabled={downloadingId === file._id}
                  className="p-2 rounded-xl text-muted hover:text-primary hover:bg-primary/10 transition-colors text-xs font-medium flex items-center gap-1"
                  title="Download"
                >
                  {downloadingId === file._id ? (
                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                </button>

                {String(file.uploader?._id || file.uploader) === String(currentUserId) && (
                  <button
                    onClick={() => deleteMutation.mutate(file._id)}
                    disabled={deleteMutation.isPending}
                    className="p-2 rounded-xl text-muted hover:text-red-500 hover:bg-red-500/10 transition-colors text-xs font-medium"
                    title="Delete file"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Preview Lightbox Modal */}
      {previewFile && (
        <FilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
      )}
    </div>
  )
}