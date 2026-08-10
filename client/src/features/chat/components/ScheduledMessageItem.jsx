import { useState } from 'react';
import { PencilIcon, TrashIcon } from '@heroicons/react/24/outline';
import { cancelScheduledMessage } from '../api/scheduledMessagesApi';

export default function ScheduledMessageItem({ message, onUpdate, onCancel }) {
  const [isCancelling, setIsCancelling] = useState(false);

  const statusColors = {
    PENDING: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    SENT: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    CANCELLED: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
    FAILED: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  };

  // Conversation name: use group name or other participant's displayName
  const conversation = message.conversation;
  let conversationName = '';
  if (conversation) {
    if (conversation.type === 'group') {
      conversationName = conversation.groupName || 'Group';
    } else {
      // Direct chat – find the other participant (assuming sender is excluded)
      const otherParticipant = conversation.participants?.find(
        p => (p.user?._id || p.user) !== (message.sender?._id || message.sender)
      );
      conversationName = otherParticipant?.user?.displayName || 'Direct Chat';
    }
  }

  const handleCancel = async () => {
    setIsCancelling(true);
    try {
      await cancelScheduledMessage(message._id);
      onCancel(message._id);
    } catch (err) {
      console.error('Cancel failed', err);
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="flex items-start justify-between p-3 border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
            {new Date(message.scheduledFor).toLocaleString()}
          </span>
          <span className={`text-xs px-2 py-0.5 rounded-full ${statusColors[message.status]}`}>
            {message.status}
          </span>
        </div>
        <p className="text-sm text-gray-800 dark:text-gray-200 mt-1 truncate">
          {message.text || '📎 File'}
        </p>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
          {conversationName}
        </p>
      </div>
      {message.status === 'PENDING' && (
        <div className="flex items-center gap-1 ml-2">
          <button
            onClick={() => onUpdate(message)}
            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
            title="Edit"
          >
            <PencilIcon className="h-4 w-4 text-gray-500" />
          </button>
          <button
            onClick={handleCancel}
            disabled={isCancelling}
            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
            title="Cancel"
          >
            <TrashIcon className="h-4 w-4 text-red-500" />
          </button>
        </div>
      )}
      {message.status === 'FAILED' && (
        <p className="text-xs text-red-500 ml-2">{message.failureReason}</p>
      )}
    </div>
  );
}