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
    thread_reply: '💬',
    github_event: '🐙',
    integration_event: '🔌',
    plugin_event: '🧩',
    webhook_event: '⚡',
    system: '🔔',
  }

  const handleClick = () => {
    if (!notification.read) readMutation.mutate()
    
    if (notification.payload?.url && String(notification.payload.url).startsWith('http')) {
      window.open(notification.payload.url, '_blank', 'noopener,noreferrer')
      return
    }

    const refId = notification.referenceId
    const conv = notification.conversation

    if (conv) {
      if (typeof conv === 'object' && conv.isGroup) {
        navigate(`/chat/group/${conv._id}`)
      } else {
        navigate(`/chat/${conv._id || conv}`)
      }
      return
    }

    switch (notification.type) {
      case 'friend_request':
        navigate('/friends/requests')
        break
      case 'friend_accepted':
        navigate('/friends/list')
        break
      case 'new_message':
      case 'mention':
        if (refId) navigate(`/chat/${refId}`)
        else navigate('/chat')
        break
      case 'incoming_call':
      case 'missed_call':
        navigate('/calls/history')
        break
      case 'group_invite':
        navigate('/chat')
        break
      case 'integration_event':
      case 'github_event':
      case 'plugin_event':
      case 'webhook_event':
        navigate('/integrations')
        break
      default:
        break
    }
  }

  const provider = notification.payload?.provider || notification.payload?.integration
  const icon = provider === 'github' ? '🐙' : (iconMap[notification.type] || 'ℹ️')

  return (
    <div
      className={`p-4 border-b border-gray-200 dark:border-gray-700 flex items-start gap-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors ${
        !notification.read ? 'bg-primary-50 dark:bg-gray-700/50' : ''
      }`}
      onClick={handleClick}
    >
      <span className="text-2xl shrink-0">{icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 dark:text-gray-100 break-words">
          {notification.payload?.message || notification.payload?.title || getDefaultMessage(notification)}
        </p>
        <p className="text-xs text-gray-500 mt-1">
          {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
        </p>
      </div>
      {!notification.read && <span className="w-2 h-2 bg-primary-500 rounded-full mt-2 shrink-0" />}
    </div>
  )
}

function getDefaultMessage(notif) {
  const provider = notif.payload?.provider || notif.payload?.integration
  if (provider === 'github' || notif.type === 'github_event') {
    return notif.payload?.title ? `GitHub: ${notif.payload.title}` : 'New GitHub activity in repository'
  }
  if (provider || ['integration_event', 'plugin_event', 'webhook_event'].includes(notif.type)) {
    return notif.payload?.title ? `${provider || 'Plugin'}: ${notif.payload.title}` : 'New integration webhook event delivered'
  }

  switch (notif.type) {
    case 'friend_request': return `${notif.from?.displayName || 'Someone'} sent you a friend request`
    case 'friend_accepted': return `${notif.from?.displayName || 'Someone'} accepted your friend request`
    case 'new_message': return `New message from ${notif.from?.displayName || 'Unknown'}`
    case 'incoming_call': return `Incoming call from ${notif.from?.displayName || 'Unknown'}`
    case 'missed_call': return `Missed call from ${notif.from?.displayName || 'Unknown'}`
    case 'mention': return `You were mentioned in a chat`
    case 'group_invite': return `You were invited to a group`
    case 'thread_reply': return `${notif.from?.displayName || 'Someone'} replied to your thread`
    case 'system': return 'System notification'
    default: return 'New notification'
  }
}