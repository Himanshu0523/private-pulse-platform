import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getGroupMembers, kickMember, changeMemberRole } from '../api/groups'
import { useAuthStore } from '@/store/authStore'

export default function MemberList({ conversationId }) {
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
    <div className="space-y-2">
      {members?.map((m) => (
        <div key={m.userId} className="flex justify-between items-center p-2 bg-white dark:bg-gray-800 rounded">
          <div>
            <span className="font-medium">{m.displayName}</span>
            {m.role === 'admin' && <span className="text-xs text-primary-500 ml-1">Admin</span>}
          </div>
          {isAdmin && m.userId !== user._id && (
            <div className="flex gap-2">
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
  )
}