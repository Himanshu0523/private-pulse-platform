import { ClockIcon } from '@heroicons/react/24/outline';

const quickOptions = [
  { label: 'Later today', hours: 3 },
  { label: 'Tomorrow 9 AM', hours: () => {
      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(9, 0, 0, 0);
      return Math.floor((tomorrow - now) / 1000 / 60 / 60);
  }},
  { label: 'Next Monday 10 AM', hours: () => {
      const now = new Date();
      const day = now.getDay();
      const diff = (8 - day) % 7 || 7; // next Monday
      const nextMonday = new Date(now);
      nextMonday.setDate(now.getDate() + diff);
      nextMonday.setHours(10, 0, 0, 0);
      return Math.floor((nextMonday - now) / 1000 / 60 / 60);
  }},
];

function getTimeFromHours(hours) {
  if (typeof hours === 'function') {
    return new Date(Date.now() + hours() * 60 * 60 * 1000);
  }
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

export default function QuickScheduleOptions({ onSelect }) {
  return (
    <div className="space-y-1">
      {quickOptions.map((opt) => (
        <button
          key={opt.label}
          type="button"
          onClick={() => {
            const date = getTimeFromHours(opt.hours);
            onSelect(date);
          }}
          className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md flex items-center gap-2"
        >
          <ClockIcon className="h-4 w-4 text-gray-500" />
          <span className="text-gray-700 dark:text-gray-200">{opt.label}</span>
        </button>
      ))}
    </div>
  );
}