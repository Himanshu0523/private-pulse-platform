import { X } from 'lucide-react';

export default function ThreadHeader({ threadInfo, isLoading, onClose }) {
  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
      <div>
        <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
          Thread
        </h3>
        {threadInfo && (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {threadInfo.replyCount || 0} {threadInfo.replyCount === 1 ? 'reply' : 'replies'}
          </p>
        )}
      </div>
      <button
        onClick={onClose}
        className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        title="Close Thread"
      >
        <X className="h-5 w-5" />
      </button>
    </div>
  );
}
