import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useSendFriendRequest } from '@/features/friends/hooks/useSendFriendRequest'
import { useCreateConversation } from '@/features/chat/hooks/useCreateConversation'
import CustomStatusModal from './CustomStatusModal'
import { MessageSquare, UserPlus, Settings, Pencil } from 'lucide-react'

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
    online: 'bg-emerald-500',
    away: 'bg-amber-400',
    busy: 'bg-rose-500',
    offline: 'bg-gray-400',
  }

  const statusLabel = {
    online: 'Online',
    away: 'Away',
    busy: 'Busy',
    offline: 'Offline',
  }

  const status = user.status || 'offline'

  return (
    <Card className="max-w-2xl mx-auto overflow-hidden">
      {/* Banner gradient */}
      <div className="h-24 bg-gradient-to-br from-[var(--pulse-primary)]/30 via-[var(--pulse-primary)]/10 to-transparent" />

      <div className="px-6 pb-6">
        {/* Avatar */}
        <div className="relative -mt-12 mb-4 w-fit">
          <img
            src={user.avatar || '/default-avatar.png'}
            alt={user.displayName}
            className="w-20 h-20 rounded-2xl object-cover border-4 border-[var(--pulse-surface)] shadow-lg"
          />
          <span
            className={`absolute bottom-1 right-1 w-3.5 h-3.5 rounded-full border-2 border-[var(--pulse-surface)] ${statusColor[status]}`}
          />
        </div>

        {/* Name & status */}
        <div className="mb-4">
          <h2 className="text-xl font-bold text-[var(--pulse-text)]">
            {user.displayName}
          </h2>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-sm text-[var(--pulse-text-secondary)]">{user.email}</span>
            <span className="text-[var(--pulse-border-subtle)]">·</span>
            <span className="text-sm font-medium capitalize text-[var(--pulse-text-secondary)]">
              {statusLabel[status]}
            </span>
          </div>

          {user.customStatus && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 mt-2 rounded-full bg-[var(--pulse-surface-hover)] border border-[var(--pulse-border-subtle)] text-xs text-[var(--pulse-text)]">
              <span>{user.customStatus}</span>
            </div>
          )}

          {user.bio && (
            <p className="mt-3 text-sm text-[var(--pulse-text-secondary)] leading-relaxed max-w-md">
              {user.bio}
            </p>
          )}
        </div>

        {/* Actions */}
        {isOwn ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsStatusModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] hover:bg-[var(--pulse-surface-hover)] text-[var(--pulse-text)] transition-colors cursor-pointer"
            >
              {user.customStatus ? 'Edit status' : 'Set a status'}
            </button>
            <Link to="/profile/edit">
              <button
                type="button"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit profile
              </button>
            </Link>
            <Link to="/settings">
              <button
                type="button"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] hover:bg-[var(--pulse-surface-hover)] text-[var(--pulse-text)] transition-colors cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                Settings
              </button>
            </Link>
          </div>
        ) : (
          <div className="flex gap-3">
            <button
              type="button"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white transition-colors cursor-pointer disabled:opacity-60"
              onClick={() => handleMessage(user._id)}
              disabled={creatingConversation}
            >
              <MessageSquare className="w-4 h-4" />
              {creatingConversation ? 'Opening...' : 'Message'}
            </button>

            <button
              type="button"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] hover:bg-[var(--pulse-surface-hover)] text-[var(--pulse-text)] transition-colors cursor-pointer disabled:opacity-60"
              onClick={handleFriendRequest}
              disabled={sendingRequest}
            >
              <UserPlus className="w-4 h-4" />
              {sendingRequest ? 'Sending...' : 'Connect'}
            </button>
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