import React, { useState } from 'react';
import axios from '@/services/axios';

export default function PreviewError({ url, messageId }) {
  const [retrying, setRetrying] = useState(false);

  const handleRetry = async () => {
    if (!messageId) return;
    setRetrying(true);
    try {
      await axios.post(`/api/messages/${messageId}/retry-preview`);
    } catch (err) {
      console.error('Failed to retry preview', err);
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="mt-2.5 max-w-md border border-red-200 dark:border-red-900/50 rounded-xl p-3 bg-red-50/50 dark:bg-red-950/20 text-xs flex items-center justify-between gap-2">
      <span className="text-red-700 dark:text-red-300 truncate">
        Failed to load preview for <a href={url} target="_blank" rel="noopener noreferrer" className="underline font-medium">{url}</a>
      </span>
      <div className="flex items-center gap-1.5 flex-shrink-0">
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="px-2 py-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-gray-700 dark:text-gray-200 hover:bg-gray-50"
        >
          Open Link
        </a>
        <button
          onClick={handleRetry}
          disabled={retrying}
          className="px-2 py-1 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
        >
          {retrying ? '...' : 'Retry'}
        </button>
      </div>
    </div>
  );
}
