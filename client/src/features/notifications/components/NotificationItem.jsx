import { useMutation, useQueryClient } from '@tanstack/react-query'
import { markAsRead } from '../api/notifications'
import { useNotificationStore } from '../store/notificationStore'
import { formatDistanceToNow } from 'date-fns' // optional, or use custom

export default function NotificationItem({ notification }) {
  const queryClient = useQueryClient()
  const decrementUnread = useNotificationStore((s) => s.decrementUnread)
  const readMutation = useMutation({
    mutationFn: () => markAsRead(notification._id),
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications'])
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

  return (
    <div
      className={`p-4 border-b border-gray-200 dark:border-gray-700 flex items-start gap-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 ${
        !notification.read ? 'bg-primary-50 dark:bg-gray-700/50' : ''
      }`}
      onClick={() => {
        if (!notification.read) readMutation.mutate()
      }}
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
  console.log("lhfvkjeovno d_________________" , notif);
  
  switch (notif.type) {
    case 'friend_request': return `${notif.from?.displayName || 'Someone'} sent you a friend request`
    case 'friend_accepted': return `${notif.from?.displayName || 'Someone'} accepted your friend request`
    case 'new_message': return `New message from ${notif.from?.displayName || 'Unknown'}`
    case 'incoming_call': return `Incoming call from ${notif.from?.displayName || 'Unknown'}`
    case 'missed_call': return `Missed call from ${notif.from?.displayName || 'Unknown'}`
    case 'mention': return `You were mentioned in a chat`
    case 'group_invite': return `You were invited to a group`
    default: return 'New notification'
  }
}