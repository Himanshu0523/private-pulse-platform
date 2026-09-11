import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getGroupMembers, leaveGroup } from '../api/groups'
import { useAuthStore } from '@/store/authStore'
import { Users, Settings, LogOut, Mail, Sparkles } from 'lucide-react'
import AddMembersModal from './AddMembersModal'
import EditGroupModal from './EditGroupModal'
import MemberListModal from './MemberListModal'
import ChatSummaryModal from './ChatSummaryModal'
import ChannelEmailBridgeModal from '@/features/integrations/components/ChannelEmailBridgeModal'

export default function GroupChatHeader({ conversation }) {
  const { conversationId } = useParams()
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const [showMembers, setShowMembers] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [showSummary, setShowSummary] = useState(false)
  const [showEmailBridge, setShowEmailBridge] = useState(false)

  const isAdmin = conversation?.admins?.includes(user?._id)

  const { data: members } = useQuery({
    queryKey: ['group-members', conversationId],
    queryFn: () => getGroupMembers(conversationId),
    enabled: !!conversationId,
  })

  return (
    <div className="border-b p-3 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <h2 className="font-bold">{conversation?.groupName}</h2>
        <span className="text-xs text-gray-500">{members?.length} members</span>
      </div>
      <div className="flex gap-2">
        <button onClick={() => setShowSummary(true)} className="p-1 rounded hover:bg-gray-100 text-indigo-500" title="AI Summary">
          <Sparkles className="w-5 h-5" />
        </button>
        <button
          onClick={() => setShowEmailBridge(true)}
          className="p-1 rounded hover:bg-gray-100 text-purple-500"
          title="Channel Email Bridge"
        >
          <Mail className="w-5 h-5" />
        </button>
        <button onClick={() => setShowMembers(true)} className="p-1 rounded hover:bg-gray-100">
          <Users className="w-5 h-5" />
        </button>
        {isAdmin && (
          <>
            <button onClick={() => setShowAdd(true)} className="p-1 rounded hover:bg-gray-100">
              + User
            </button>
            <button onClick={() => setShowEdit(true)} className="p-1 rounded hover:bg-gray-100">
              <Settings className="w-5 h-5" />
            </button>
          </>
        )}
        <button
          onClick={async () => {
            await leaveGroup(conversationId)
            navigate('/chat')
          }}
          className="p-1 rounded hover:bg-gray-100 text-red-500"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </div>

      {showMembers && <MemberListModal conversationId={conversationId} onClose={() => setShowMembers(false)} />}
      {showAdd && <AddMembersModal conversationId={conversationId} onClose={() => setShowAdd(false)} />}
      {showEdit && <EditGroupModal conversation={conversation} onClose={() => setShowEdit(false)} />}
      {showSummary && <ChatSummaryModal conversationId={conversationId} onClose={() => setShowSummary(false)} />}
      {showEmailBridge && (
        <ChannelEmailBridgeModal
          conversation={conversation}
          workspaceId={conversation?.workspaceId || user?.workspaceId}
          onClose={() => setShowEmailBridge(false)}
        />
      )}
    </div>
  )
}