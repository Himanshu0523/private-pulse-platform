import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { markAsRead } from '../api/notifications'
import { useNotificationStore } from '../store/notificationStore'
import { formatDistanceToNow } from 'date-fns'

export default function NotificationItem({ notification }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const decrementUnread = useNotificationStore((s) => s.decrementUnread)
  
  const readMutation = useMutation({
    mutationFn: () => markAsRead(notification._id),
    onSuccess: () => {
      // Use v5 object syntax for invalidation and cover all query keys
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['notification_hub_data'] })
      queryClient.invalidateQueries({ queryKey: ['unreadCount'] })
      decrementUnread()
    },
  })

  const iconMap = {
    friend_request: '👋',
    friend_accepted: '✅',
    new_message: '💬',
    incoming_call: '📞',
    missed_call: '📵',
    mention: '@',
    group_invite: '👥',
  }

  const handleClick = () => {
    if (!notification.read) readMutation.mutate()
    
    const refId = notification.referenceId
    const conv = notification.conversation

    switch (notification.type) {
      case 'friend_request':
        navigate('/friends/requests')
        break
      case 'friend_accepted':
        navigate('/friends/list')
        break
      case 'new_message':
      case 'mention':
        if (conv?.isGroup) {
          navigate(`/chat/group/${conv._id || conv}`)
        } else {
          navigate(`/chat/${conv?._id || conv || refId}`)
        }
        break
      case 'incoming_call':
      case 'missed_call':
        navigate('/calls/history')
        break
      case 'group_invite':
        navigate('/chat')
        break
      default:
        break
    }
  }

  return (
    <div
      className={`p-4 border-b border-gray-200 dark:border-gray-700 flex items-start gap-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 ${
        !notification.read ? 'bg-primary-50 dark:bg-gray-700/50' : ''
      }`}
      onClick={handleClick}
    >
      <span className="text-2xl">{iconMap[notification.type] || 'ℹ️'}</span>
      <div className="flex-1">
        <p className="text-sm">
          {notification.payload?.message || getDefaultMessage(notification)}
        </p>
        <p className="text-xs text-gray-500 mt-1">
          {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
        </p>
      </div>
      {!notification.read && <span className="w-2 h-2 bg-primary-500 rounded-full mt-2" />}
    </div>
  )
}

function getDefaultMessage(notif) {
  switch (notif.type) {
    case 'friend_request': return `${notif.from?.displayName || 'Someone'} sent you a friend request`
    case 'friend_accepted': return `${notif.from?.displayName || 'Someone'} accepted your friend request`
    case 'new_message': return `New message from ${notif.from?.displayName || 'Unknown'}`
    case 'incoming_call': return `Incoming call from ${notif.from?.displayName || 'Unknown'}`
    case 'missed_call': return `Missed call from ${notif.from?.displayName || 'Unknown'}`
    case 'mention': return `You were mentioned in a chat`
    case 'group_invite': return `You were invited to a group`
    case 'thread_reply': return `${notif.from?.displayName || 'Someone'} replied to your thread`
    default: return 'New notification'
  }
}