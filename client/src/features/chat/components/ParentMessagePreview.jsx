import { format } from 'date-fns'; // or your date utility

export default function ParentMessagePreview({ threadInfo, isLoading }) {
  if (isLoading) {
    return (
      <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800 animate-pulse">
        <div className="h-3 bg-gray-200 dark:bg-gray-600 rounded w-3/4 mb-2"></div>
        <div className="h-3 bg-gray-200 dark:bg-gray-600 rounded w-1/2"></div>
      </div>
    );
  }

  if (!threadInfo) return null;

  return (
    <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800">
      <div className="flex items-center gap-2 mb-1">
        <img
          src={threadInfo.sender?.avatar || '/default-avatar.png'}
          alt=""
          className="w-5 h-5 rounded-full"
        />
        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
          {threadInfo.sender?.displayName || 'Unknown'}
        </span>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {format(new Date(threadInfo.createdAt), 'p · MMM d')}
        </span>
      </div>
      <p className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap break-words">
        {threadInfo.text}
        {threadInfo.fileUrl && (
          <span className="text-blue-500 block mt-1">📎 {threadInfo.fileMeta?.originalName}</span>
        )}
      </p>
    </div>
  );
}