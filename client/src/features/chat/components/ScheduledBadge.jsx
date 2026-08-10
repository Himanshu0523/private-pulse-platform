import { ClockIcon } from '@heroicons/react/24/outline';

export default function ScheduledBadge({ count, onClick }) {
  if (count === 0) return null;

  return (
    <button
      onClick={onClick}
      className="relative p-1 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
      title="Scheduled messages"
    >
      <ClockIcon className="h-5 w-5" />
      {count > 0 && (
        <span className="absolute -top-1 -right-1 bg-blue-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
          {count}
        </span>
      )}
    </button>
  );
}