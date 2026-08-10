// import { useParams, useNavigate } from 'react-router-dom'
// import { useQuery } from '@tanstack/react-query'
// import { getConversations } from '@/features/chat/api/conversations'
// import GroupEditForm from '@/features/chat/components/GroupEditForm'
// import { ArrowLeft } from 'lucide-react'

// export default function GroupEditPage() {
//   const { conversationId } = useParams()
//   const navigate = useNavigate()
//   const { data: conversations } = useQuery({
//     queryKey: ['conversations'],
//     queryFn: getConversations,
//   })
//   const conversation = conversations?.find((c) => c._id === conversationId)

//   if (!conversation) return <div className="p-6">Loading...</div>

//   return (
//     <div className="p-6 max-w-lg mx-auto">
//       <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm mb-6 hover:underline">
//         <ArrowLeft className="w-4 h-4" /> Back
//       </button>
//       <h1 className="text-2xl font-bold mb-4">Edit Group</h1>
//       <GroupEditForm conversation={conversation} onSuccess={() => navigate(-1)} />
//     </div>
//   )
// }

import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getConversations } from '@/features/chat/api/conversations'
import GroupEditForm from '@/features/chat/components/GroupEditForm'
import { ArrowLeft } from 'lucide-react'

export default function GroupEditPage() {
  const { conversationId } = useParams()
  const navigate = useNavigate()
  const { data: conversations } = useQuery({
    queryKey: ['conversations'],
    queryFn: getConversations,
  })
  const conversation = conversations?.find((c) => c._id === conversationId)

  if (!conversation) return <div className="p-6 text-text bg-background min-h-screen">Loading...</div>

  return (
    <div className="p-6 max-w-2xl mx-auto bg-background min-h-screen text-text">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm mb-6 hover:underline text-muted hover:text-text transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to chat
      </button>
      <h1 className="text-2xl font-bold mb-4 text-text">Edit Group</h1>
      <GroupEditForm conversation={conversation} onSuccess={() => navigate(-1)} />
    </div>
  )
}