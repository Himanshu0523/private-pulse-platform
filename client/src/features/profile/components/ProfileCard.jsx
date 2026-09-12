import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useSendFriendRequest } from '@/features/friends/hooks/useSendFriendRequest'
import { useCreateConversation } from '@/features/chat/hooks/useCreateConversation'
import CustomStatusModal from './CustomStatusModal'

export default function ProfileCard({ user, isOwn = false }) {
  const navigate = useNavigate()
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false)

  const {
    mutate: sendFriendRequest,
    isPending: sendingRequest,
  } = useSendFriendRequest()

  const {
    mutateAsync: createConversation,
    isPending: creatingConversation,
  } = useCreateConversation()

  const handleFriendRequest = () => {
    sendFriendRequest(user._id)
  }

  const handleMessage = async (userId) => {
    try {
      const conversation = await createConversation({ type: 'direct', userId })
      navigate(`/chat/${conversation._id}`)
    } catch (err) {
      console.error(err)
    }
  }

  const statusColor = {
    online: 'bg-green-500',
    away: 'bg-yellow-500',
    busy: 'bg-red-500',
    offline: 'bg-gray-400',
  }

  const status = user.status || 'offline'

  return (
    <Card className="max-w-2xl mx-auto p-6">
      <div className="flex flex-col items-center gap-4">

        <img
          src={user.avatar || '/default-avatar.png'}
          alt={user.displayName}
          className="w-24 h-24 rounded-full object-cover border"
        />

        <div className="text-center">

          <h2 className="text-2xl font-bold">
            {user.displayName}
          </h2>

          <p className="text-gray-500">
            {user.email}
          </p>

          <div className="flex items-center justify-center gap-2 mt-2">
            <span
              className={`w-2 h-2 rounded-full ${statusColor[status]}`}
            />
            <span className="capitalize text-sm font-medium text-slate-300">
              {status}
            </span>
          </div>

          {user.customStatus && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 mt-2 rounded-full bg-slate-800/80 border border-slate-700/60 text-xs text-slate-200">
              <span>{user.customStatus}</span>
            </div>
          )}

          {user.bio && (
            <p className="mt-3 text-sm text-slate-400">
              {user.bio}
            </p>
          )}

        </div>

        {isOwn ? (
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button variant="outline" size="sm" onClick={() => setIsStatusModalOpen(true)}>
              {user.customStatus ? 'Edit Status' : 'Set Status'}
            </Button>
            <Link to="/profile/edit">
              <Button size="sm">Edit Profile</Button>
            </Link>
            <Link to="/settings">
              <Button variant="outline" size="sm">
                Settings
              </Button>
            </Link>
          </div>
        ) : (

          <div className="flex gap-3">
            <Button
              onClick={() => handleMessage(user._id)}
              disabled={creatingConversation}
            >
              {creatingConversation
                ? 'Opening...'
                : 'Send Message'}
            </Button>

            <Button
              variant="outline"
              onClick={handleFriendRequest}
              disabled={sendingRequest}
            >
              {sendingRequest
                ? 'Sending...'
                : 'Add Friend'}
            </Button>
          </div>
        )}
      </div>

      {isOwn && (
        <CustomStatusModal
          isOpen={isStatusModalOpen}
          onClose={() => setIsStatusModalOpen(false)}
        />
      )}
    </Card>
  )
}