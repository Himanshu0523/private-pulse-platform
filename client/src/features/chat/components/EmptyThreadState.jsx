import { ChatBubbleLeftRightIcon } from '@heroicons/react/24/outline';

export default function EmptyThreadState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-gray-400 dark:text-gray-500">
      <div className="w-12 h-12 rounded-full bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center mb-3">
        <ChatBubbleLeftRightIcon className="w-6 h-6 text-indigo-500" />
      </div>
      <p className="font-semibold text-gray-700 dark:text-gray-300 mb-1">No replies in this thread yet</p>
      <p className="text-xs max-w-xs">Start a focused topic branch reply below to keep the main channel clean.</p>
    </div>
  );
}
