import { useParams, Link } from 'react-router-dom'
import FileUpload from '@/features/files/components/FileUpload'
import FileList from '@/features/files/components/FileList'

export default function FilesListPage() {
  const { conversationId } = useParams()

  if (!conversationId) {
    return (
      <div className="py-8 text-center">
        <h1 className="text-2xl font-bold mb-4">Files</h1>
        <p className="text-gray-500">Please select a conversation to view files.</p>
        <Link to="/chat" className="text-primary-600 underline">Go to Chat</Link>
      </div>
    )
  }

  return (
    <div className="py-6">
      <h1 className="text-2xl font-bold mb-6">Files in Conversation</h1>
      <FileUpload conversationId={conversationId} />
      <div className="mt-8">
        <FileList conversationId={conversationId} />
      </div>
    </div>
  )
}