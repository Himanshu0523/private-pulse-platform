import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getGroupMembers, kickMember, changeMemberRole } from '../api/groups'
import { useAuthStore } from '@/store/authStore'
import { X } from 'lucide-react'

export default function MemberListModal({ conversationId, onClose }) {
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()
  const { data: members } = useQuery({
    queryKey: ['group-members', conversationId],
    queryFn: () => getGroupMembers(conversationId),
  })

  const isAdmin = members?.some((m) => m.userId === user?._id && m.role === 'admin')

  const kickMutation = useMutation({
    mutationFn: ({ userId }) => kickMember({ conversationId, userId }),
    onSuccess: () => queryClient.invalidateQueries(['group-members', conversationId]),
  })

  const roleMutation = useMutation({
    mutationFn: ({ userId, action }) => changeMemberRole({ conversationId, userId, action }),
    onSuccess: () => queryClient.invalidateQueries(['group-members', conversationId]),
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-800 rounded-lg w-80 max-h-96 overflow-y-auto p-4">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-bold">Members</h3>
          <button onClick={onClose}><X className="w-5 h-5" /></button>
        </div>
        {members?.map((m) => (
          <div key={m.userId} className="flex justify-between items-center py-1">
            <div>
              <span>{m.displayName}</span>
              {m.role === 'admin' && <span className="text-xs text-primary-500 ml-1">Admin</span>}
            </div>
            {isAdmin && m.userId !== user._id && (
              <div className="flex gap-1">
                <button
                  onClick={() => roleMutation.mutate({ userId: m.userId, action: m.role === 'admin' ? 'demote' : 'promote' })}
                  className="text-xs underline"
                >
                  {m.role === 'admin' ? 'Demote' : 'Promote'}
                </button>
                <button
                  onClick={() => kickMutation.mutate({ userId: m.userId })}
                  className="text-xs text-red-500 underline"
                >
                  Kick
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}