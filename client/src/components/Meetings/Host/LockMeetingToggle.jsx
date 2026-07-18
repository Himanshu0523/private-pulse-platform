import { LockClosedIcon, LockOpenIcon } from '@heroicons/react/24/outline';

export default function LockMeetingToggle({ isLocked, onToggle, isHost }) {
  if (!isHost) return null;
  return (
    <button
      onClick={onToggle}
      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${isLocked ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'} hover:bg-gray-200`}
    >
      {isLocked ? <LockClosedIcon className="h-4 w-4" /> : <LockOpenIcon className="h-4 w-4" />}
      {isLocked ? 'Unlock meeting' : 'Lock meeting'}
    </button>
  );
}