import { useParams, useNavigate } from 'react-router-dom'
import MemberList from '@/features/chat/components/MemberList'
import { ArrowLeft } from 'lucide-react'

export default function MemberListPage() {
  const { conversationId } = useParams()
  const navigate = useNavigate()

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm mb-6 hover:underline">
        <ArrowLeft className="w-4 h-4" /> Back to chat
      </button>
      <h1 className="text-2xl font-bold mb-4">Group Members</h1>
      <MemberList conversationId={conversationId} />
    </div>
  )
}