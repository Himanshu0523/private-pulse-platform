import React from 'react';

export default function PreviewSkeleton() {
  return (
    <div className="mt-2.5 max-w-md border border-gray-200 dark:border-gray-700/80 rounded-xl p-3 bg-gray-50/70 dark:bg-gray-800/50 animate-pulse flex gap-3 items-center">
      <div className="w-12 h-12 rounded-lg bg-gray-200 dark:bg-gray-700 flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
        <div className="h-2.5 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
      </div>
    </div>
  );
}
