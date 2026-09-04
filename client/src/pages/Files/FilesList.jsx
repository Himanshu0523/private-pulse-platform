import { useParams, Link } from 'react-router-dom'
import FileUpload from '@/features/files/components/FileUpload'
import FileList from '@/features/files/components/FileList'
import { FolderKanban, ArrowLeft } from 'lucide-react'

export default function FilesListPage() {
  const { conversationId } = useParams()

  if (!conversationId) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-background text-text">
        <div className="p-8 bg-surface/80 dark:bg-surface/90 border border-border rounded-2xl shadow-xl text-center max-w-md w-full backdrop-blur-md">
          <FolderKanban className="w-12 h-12 text-primary mx-auto mb-3 opacity-80" />
          <h1 className="text-xl font-bold mb-2">Files Workspace</h1>
          <p className="text-sm text-muted mb-6">Select a conversation to inspect and manage shared files.</p>
          <Link
            to="/chat"
            className="px-4 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-xl transition-all shadow-md inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" /> Go to Chat
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-text p-4 sm:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-surface/80 dark:bg-surface/90 border border-border/80 rounded-2xl shadow-sm backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Link
            to={`/chat`}
            className="p-2 rounded-xl text-muted hover:text-text hover:bg-surface2 transition-colors"
            title="Back to chat"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-text flex items-center gap-2">
              <FolderKanban className="w-5 h-5 text-primary" />
              Shared Files & Media
            </h1>
            <p className="text-xs text-muted">Manage documents, images, and attachments shared in this chat</p>
          </div>
        </div>
      </div>

      {/* Upload Zone */}
      <FileUpload conversationId={conversationId} />

      {/* File List Grid */}
      <div className="pt-2">
        <FileList conversationId={conversationId} />
      </div>
    </div>
  )
}