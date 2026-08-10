import { useEffect, useState } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { getScheduledMessages } from '../api/scheduledMessagesApi';
import ScheduledMessageItem from './ScheduledMessageItem';

export default function ScheduledMessagesDrawer({ isOpen, onClose, onEdit }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      getScheduledMessages()
        .then((res) => setMessages(res.data || []))
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [isOpen]);

  const handleCancel = (id) => {
    setMessages((prev) => prev.filter((m) => m._id !== id));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-40 w-full max-w-sm bg-white dark:bg-gray-800 shadow-lg border-l border-gray-200 dark:border-gray-700 flex flex-col">
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Scheduled Messages</h2>
        <button onClick={onClose} className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded">
          <XMarkIcon className="h-5 w-5 text-gray-500" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {loading && (
          <div className="p-4 text-center text-gray-500">Loading...</div>
        )}
        {!loading && messages.length === 0 && (
          <div className="p-4 text-center text-gray-400">No scheduled messages</div>
        )}
        {messages.map((msg) => (
          <ScheduledMessageItem
            key={msg._id}
            message={msg}
            onUpdate={() => onEdit(msg)}
            onCancel={handleCancel}
          />
        ))}
      </div>
    </div>
  );
}