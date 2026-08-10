import { useState, useEffect } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import ScheduleTimePicker from './ScheduleTimePicker';
import QuickScheduleOptions from './QuickScheduleOptions';
import { scheduleMessage, updateScheduledMessage } from '../api/scheduledMessagesApi';

export default function ScheduleMessageModal({
  isOpen,
  onClose,
  conversationId,
  messageText = '',
  file = null,
  replyTo = null,
  mentions = [],
  existingMessage = null,    // 👈 NEW: existing message object for editing
}) {
  const [text, setText] = useState(messageText);
  const [scheduledFor, setScheduledFor] = useState(
    existingMessage
      ? new Date(existingMessage.scheduledFor)
      : new Date(Date.now() + 3600000) // default: 1 hour later
  );
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const isEditing = !!existingMessage;

  useEffect(() => {
    if (isOpen) {
      if (isEditing) {
        setText(existingMessage.text || '');
        setScheduledFor(new Date(existingMessage.scheduledFor));
      } else {
        setText(messageText);
        setScheduledFor(new Date(Date.now() + 3600000));
      }
      setError('');
    }
  }, [isOpen, isEditing, existingMessage, messageText]);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (!text.trim() && !file) return;
    setSending(true);
    setError('');
    try {
      if (isEditing) {
        await updateScheduledMessage(existingMessage._id, {
          text: text.trim(),
          scheduledFor: scheduledFor.toISOString(),
        });
      } else {
        await scheduleMessage({
          conversationId,
          text: text.trim(),
          fileUrl: file?.url || null,
          fileMeta: file?.meta || null,
          replyTo,
          mentions,
          scheduledFor: scheduledFor.toISOString(),
        });
      }
      onClose(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-5 mx-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {isEditing ? 'Edit Scheduled Message' : 'Schedule Message'}
          </h3>
          <button onClick={() => onClose(false)} className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Message preview (if editing, show text area) */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Message</label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full border rounded-md px-3 py-2 text-sm dark:bg-gray-800 dark:border-gray-600 resize-none"
            rows={2}
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date & time</label>
          <ScheduleTimePicker value={scheduledFor} onChange={setScheduledFor} />
        </div>

        <div className="mb-4">
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Quick options</p>
          <QuickScheduleOptions onSelect={setScheduledFor} />
        </div>

        {error && <p className="text-red-500 text-sm mb-3">{error}</p>}

        <div className="flex justify-end gap-2">
          <button
            onClick={() => onClose(false)}
            className="px-4 py-2 text-sm rounded-md border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={sending || (!text.trim() && !file)}
            className="px-4 py-2 text-sm rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {isEditing ? 'Update' : 'Schedule Send'}
          </button>
        </div>
      </div>
    </div>
  );
}